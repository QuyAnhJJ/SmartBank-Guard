import { Injectable, NotFoundException } from '@nestjs/common';
import { FraudAlertStatus } from '@prisma/client';
import type { CurrentUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactions: TransactionsService,
    private readonly realtime: RealtimeGateway
  ) {}

  list() {
    return this.prisma.fraudAlert.findMany({ include: { transaction: { include: { riskResult: true } }, customer: { include: { user: true } } }, orderBy: { createdAt: 'desc' } });
  }

  async get(id: string) {
    const alert = await this.prisma.fraudAlert.findUnique({
      where: { id },
      include: {
        transaction: { include: { riskResult: { include: { modelPrediction: true } }, senderAccount: true, receiverAccount: true, evaluations: { include: { rule: true } } } },
        cases: true,
        customer: { include: { user: true, profile: true } }
      }
    });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  async updateStatus(user: CurrentUser, id: string, status: string) {
    const updated = await this.prisma.fraudAlert.update({ where: { id }, data: { status: status as FraudAlertStatus } });
    await this.audit(user, 'ALERT_STATUS_UPDATED', id, { status });
    this.realtime.emit('fraud.alert.updated', updated);
    return updated;
  }

  async approve(user: CurrentUser, id: string) {
    const alert = await this.get(id);
    const transaction = await this.transactions.analystApprove(user, alert.transactionId);
    await this.updateStatus(user, id, 'RESOLVED');
    return transaction;
  }

  async block(user: CurrentUser, id: string) {
    const alert = await this.get(id);
    const transaction = await this.transactions.analystBlock(user, alert.transactionId);
    await this.updateStatus(user, id, 'RESOLVED');
    return transaction;
  }

  async mark(user: CurrentUser, id: string, action: string) {
    const alert = await this.get(id);
    await this.audit(user, action, id, {
      transactionId: alert.transactionId,
      customerId: alert.customerId,
      label: action === 'MARK_FRAUD' ? 'FRAUD' : 'FALSE_POSITIVE',
      riskScore: alert.transaction.riskResult?.finalRiskScore,
      modelVersion: alert.transaction.riskResult?.modelVersion,
      triggeredRules: alert.transaction.riskResult?.triggeredRules
    });
    if (action === 'MARK_FRAUD') {
      await this.prisma.customerProfile.update({ where: { id: alert.customerId }, data: { previousAlertCount: { increment: 1 }, riskScore: { increment: 5 } } });
    }
    return this.updateStatus(user, id, 'RESOLVED');
  }

  private audit(user: CurrentUser, action: string, entityId: string, metadata: object) {
    return this.prisma.auditLog.create({ data: { actorUserId: user.sub, action, entityType: 'FraudAlert', entityId, metadata } });
  }
}
