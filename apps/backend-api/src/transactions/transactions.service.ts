import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RiskLevel, TransactionStatus } from '@prisma/client';
import { createTransactionCode } from '@smartbank/shared-utils';
import type { CurrentUser } from '../common/current-user.decorator';
import { FraudQueueService } from '../fraud/fraud-queue.service';
import { FraudService } from '../fraud/fraud.service';
import { OtpService } from '../otp/otp.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import type { CreateTransactionDto } from './dto';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fraud: FraudService,
    private readonly fraudQueue: FraudQueueService,
    private readonly otp: OtpService,
    private readonly realtime: RealtimeGateway
  ) {}

  async create(user: CurrentUser, dto: CreateTransactionDto) {
    if (!user.customerId) throw new ForbiddenException();
    const sender = await this.prisma.bankAccount.findUnique({ where: { id: dto.senderAccountId } });
    if (!sender || sender.customerId !== user.customerId) throw new ForbiddenException('Sender account is not available');
    if (sender.status === 'LOCKED') throw new BadRequestException('Sender account is locked');

    const existing = await this.prisma.transaction.findUnique({
      where: { customerId_idempotencyKey: { customerId: user.customerId, idempotencyKey: dto.idempotencyKey } },
      include: { riskResult: true }
    });
    if (existing) return existing;

    const receiver = await this.prisma.bankAccount.findUnique({ where: { accountNumber: dto.receiverAccountNumber } });
    const transaction = await this.prisma.transaction.create({
      data: {
        transactionCode: createTransactionCode(),
        customerId: user.customerId,
        senderAccountId: sender.id,
        receiverAccountId: receiver?.id,
        receiverAccountNumber: dto.receiverAccountNumber,
        amount: dto.amountMinor,
        currency: 'VND',
        description: dto.description,
        status: TransactionStatus.PROCESSING,
        idempotencyKey: dto.idempotencyKey,
        deviceId: dto.deviceId ?? 'browser-demo',
        ipAddress: dto.ipAddress,
        country: dto.location?.country,
        city: dto.location?.city,
        latitude: dto.location?.latitude,
        longitude: dto.location?.longitude
      }
    });
    this.realtime.emit('transaction.created', transaction);

    if (this.fraudQueue.enabled) {
      const queued = await this.fraudQueue.enqueue({ transactionId: transaction.id, actorUserId: user.sub }).catch(() => false);
      if (queued) return transaction;
    }

    return this.processFraudEvaluation(transaction.id, user.sub);
  }

  async processFraudEvaluation(transactionId: string, actorUserId?: string | null) {
    const transaction = await this.prisma.transaction.findUniqueOrThrow({ where: { id: transactionId } });
    if (transaction.status !== TransactionStatus.PROCESSING) return transaction;

    const risk = await this.fraud.evaluate(transaction.id);
    await this.fraud.saveResult(risk);
    this.realtime.emit('fraud.evaluated', risk);

    if (risk.decision === 'APPROVE') return this.authorize(transaction.id, actorUserId, 'APPROVED_BY_ENGINE');
    if (risk.decision === 'REQUIRE_OTP') {
      await this.otp.create(transaction.id);
      return this.setStatus(transaction.id, TransactionStatus.REQUIRE_OTP, actorUserId, 'OTP_REQUIRED');
    }
    if (risk.decision === 'HOLD') {
      const held = await this.setStatus(transaction.id, TransactionStatus.UNDER_REVIEW, actorUserId, 'HELD_BY_ENGINE');
      await this.createAlert(transaction.id, risk);
      return held;
    }
    const blocked = await this.setStatus(transaction.id, TransactionStatus.BLOCKED, actorUserId, 'BLOCKED_BY_ENGINE');
    await this.createAlert(transaction.id, risk);
    return blocked;
  }

  async list(user: CurrentUser) {
    const where = user.role === 'CUSTOMER' ? { customerId: user.customerId } : {};
    return this.prisma.transaction.findMany({
      where,
      include: { riskResult: true, senderAccount: true, receiverAccount: true },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
  }

  async get(user: CurrentUser, id: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: { riskResult: true, senderAccount: true, receiverAccount: true, alerts: true, ledger: { include: { entries: true } } }
    });
    if (!transaction) throw new NotFoundException('Transaction not found');
    if (user.role === 'CUSTOMER' && transaction.customerId !== user.customerId) throw new ForbiddenException();
    return transaction;
  }

  async verifyOtp(user: CurrentUser, id: string, otp: string) {
    const transaction = await this.get(user, id);
    if (transaction.status !== TransactionStatus.REQUIRE_OTP) throw new BadRequestException('Transaction does not require OTP');
    await this.otp.verify(id, otp);
    return this.authorize(id, user.sub, 'OTP_VERIFIED');
  }

  async cancel(user: CurrentUser, id: string) {
    const transaction = await this.get(user, id);
    if (!['REQUIRE_OTP', 'PENDING'].includes(transaction.status)) throw new BadRequestException('Transaction cannot be cancelled');
    return this.setStatus(id, TransactionStatus.CANCELLED, user.sub, 'CUSTOMER_CANCELLED');
  }

  async analystApprove(user: CurrentUser, transactionId: string) {
    if (!['FRAUD_ANALYST', 'ADMIN'].includes(user.role)) throw new ForbiddenException();
    return this.authorize(transactionId, user.sub, 'ANALYST_APPROVED');
  }

  async analystBlock(user: CurrentUser, transactionId: string) {
    if (!['FRAUD_ANALYST', 'ADMIN'].includes(user.role)) throw new ForbiddenException();
    return this.setStatus(transactionId, TransactionStatus.BLOCKED, user.sub, 'ANALYST_BLOCKED');
  }

  private async authorize(transactionId: string, actorUserId: string | null | undefined, action: string) {
    const result = await this.prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUniqueOrThrow({
        where: { id: transactionId },
        include: { senderAccount: true, receiverAccount: true }
      });
      if (!transaction.receiverAccountId) throw new BadRequestException('Receiver account not found');
      if (transaction.status === TransactionStatus.COMPLETED) return transaction;
      if (Number(transaction.senderAccount.balance) < Number(transaction.amount)) {
        await tx.transaction.update({ where: { id: transactionId }, data: { status: TransactionStatus.FAILED } });
        throw new BadRequestException('Insufficient balance');
      }
      const ledger = await tx.ledgerTransaction.create({
        data: { transactionId, status: TransactionStatus.COMPLETED, postedAt: new Date() }
      });
      await tx.ledgerEntry.createMany({
        data: [
          { ledgerTransactionId: ledger.id, accountId: transaction.senderAccountId, entryType: 'DEBIT', amount: transaction.amount, currency: transaction.currency },
          { ledgerTransactionId: ledger.id, accountId: transaction.receiverAccountId, entryType: 'CREDIT', amount: transaction.amount, currency: transaction.currency }
        ]
      });
      await tx.bankAccount.update({ where: { id: transaction.senderAccountId }, data: { balance: { decrement: transaction.amount } } });
      await tx.bankAccount.update({ where: { id: transaction.receiverAccountId }, data: { balance: { increment: transaction.amount } } });
      const updated = await tx.transaction.update({
        where: { id: transactionId },
        data: { status: TransactionStatus.COMPLETED, completedAt: new Date() }
      });
      await tx.auditLog.create({ data: { actorUserId: actorUserId ?? undefined, action, entityType: 'Transaction', entityId: transactionId } });
      return updated;
    });
    this.realtime.emit('transaction.updated', result);
    return result;
  }

  private async setStatus(transactionId: string, status: TransactionStatus, actorUserId: string | null | undefined, action: string) {
    const updated = await this.prisma.transaction.update({ where: { id: transactionId }, data: { status } });
    await this.prisma.auditLog.create({ data: { actorUserId: actorUserId ?? undefined, action, entityType: 'Transaction', entityId: transactionId } });
    this.realtime.emit('transaction.updated', updated);
    return updated;
  }

  private async createAlert(transactionId: string, risk: { riskLevel: string; finalRiskScore: number; reasons: string[] }) {
    const tx = await this.prisma.transaction.findUniqueOrThrow({ where: { id: transactionId } });
    const alert = await this.prisma.fraudAlert.create({
      data: {
        transactionId,
        customerId: tx.customerId,
        title: `Risk ${risk.riskLevel} transaction`,
        description: risk.reasons.join(' '),
        riskLevel: risk.riskLevel as RiskLevel
      }
    });
    await this.notifyFraudAlert(alert.id, tx.customerId, risk);
    this.realtime.emit('fraud.alert.created', alert);
  }

  private async notifyFraudAlert(alertId: string, customerId: string, risk: { riskLevel: string; finalRiskScore: number; reasons: string[] }) {
    const recipients = await this.prisma.user.findMany({ where: { role: { in: ['FRAUD_ANALYST', 'ADMIN'] } }, select: { id: true } });
    if (recipients.length) {
      await this.prisma.notification.createMany({
        data: recipients.map((user) => ({
          userId: user.id,
          title: `Fraud alert ${risk.riskLevel}`,
          body: `Alert ${alertId} for customer ${customerId} scored ${risk.finalRiskScore}. ${risk.reasons[0] ?? ''}`.trim()
        }))
      });
    }

    const webhookUrl = process.env.FRAUD_ALERT_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ alertId, customerId, risk })
      }).catch(() => undefined);
    }
  }
}
