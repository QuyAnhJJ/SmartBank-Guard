import { Injectable, Logger } from '@nestjs/common';
import { Prisma, RiskDecision, RiskLevel } from '@prisma/client';
import { evaluateRules, type FraudRuleDefinition } from '@smartbank/fraud-rules';
import type { EnrichedTransactionFeatures, FraudRiskResult } from '@smartbank/shared-types';
import { RISK_WEIGHTS } from '@smartbank/shared-constants';
import { clampScore } from '@smartbank/shared-utils';
import { PrismaService } from '../prisma/prisma.service';
import { RedisVelocityService } from './redis-velocity.service';

@Injectable()
export class FraudService {
  private readonly logger = new Logger(FraudService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly velocity: RedisVelocityService
  ) {}

  async evaluate(transactionId: string): Promise<FraudRiskResult> {
    const started = Date.now();
    const transaction = await this.prisma.transaction.findUniqueOrThrow({
      where: { id: transactionId },
      include: { customer: { include: { user: true, profile: true } }, senderAccount: true }
    });
    const features = await this.enrich(transaction);
    const dbRules = await this.prisma.fraudRule.findMany({ where: { enabled: true, deletedAt: null } });
    const ruleResult = evaluateRules(
      dbRules.map((rule) => ({
        id: rule.id,
        code: rule.code,
        name: rule.name,
        description: rule.description,
        condition: rule.condition as FraudRuleDefinition['condition'],
        score: rule.score,
        severity: rule.severity,
        action: rule.action,
        enabled: rule.enabled,
        priority: rule.priority
      })),
      features
    );
    const behavior = this.analyzeBehavior(features);
    const ml = await this.predictWithTimeout(transaction.id, features);
    const finalRiskScore = clampScore(ruleResult.ruleScore * RISK_WEIGHTS.rule + behavior.score * RISK_WEIGHTS.behavior + ml.score * RISK_WEIGHTS.ml);
    const riskLevel = this.level(finalRiskScore);
    const decision = this.decide(finalRiskScore, ruleResult.triggeredRules.some((rule) => rule.recommendedAction === 'BLOCK'), transaction.senderAccount.status === 'LOCKED');
    const reasons = [...ruleResult.triggeredRules.map((rule) => rule.reason), ...behavior.anomalies.map((item) => item.description)];
    if (!reasons.length) reasons.push('Transaction matches the customer normal behavior profile.');

    return {
      transactionId,
      ruleScore: ruleResult.ruleScore,
      behaviorScore: behavior.score,
      mlScore: ml.score,
      finalRiskScore,
      riskLevel,
      decision,
      reasons,
      triggeredRules: ruleResult.triggeredRules,
      modelVersion: ml.modelVersion,
      modelPrediction: {
        fraudProbability: ml.fraudProbability,
        modelVersion: ml.modelVersion,
        topFeatures: ml.topFeatures,
        latencyMs: ml.latencyMs
      },
      processingTimeMs: Date.now() - started
    };
  }

  async saveResult(result: FraudRiskResult) {
    const saved = await this.prisma.transactionRiskResult.upsert({
      where: { transactionId: result.transactionId },
      create: {
        transactionId: result.transactionId,
        ruleScore: result.ruleScore,
        behaviorScore: result.behaviorScore,
        mlScore: result.mlScore,
        finalRiskScore: result.finalRiskScore,
        riskLevel: result.riskLevel as RiskLevel,
        decision: result.decision as RiskDecision,
        reasons: result.reasons as Prisma.InputJsonValue,
        triggeredRules: result.triggeredRules as unknown as Prisma.InputJsonValue,
        modelVersion: result.modelVersion,
        processingTimeMs: result.processingTimeMs,
        modelPrediction: result.modelPrediction
          ? {
              create: {
                fraudProbability: result.modelPrediction.fraudProbability,
                modelVersion: result.modelPrediction.modelVersion,
                topFeatures: result.modelPrediction.topFeatures as unknown as Prisma.InputJsonValue,
                latencyMs: result.modelPrediction.latencyMs
              }
            }
          : undefined
      },
      update: {
        ruleScore: result.ruleScore,
        behaviorScore: result.behaviorScore,
        mlScore: result.mlScore,
        finalRiskScore: result.finalRiskScore,
        riskLevel: result.riskLevel as RiskLevel,
        decision: result.decision as RiskDecision,
        reasons: result.reasons as Prisma.InputJsonValue,
        triggeredRules: result.triggeredRules as unknown as Prisma.InputJsonValue,
        modelVersion: result.modelVersion,
        processingTimeMs: result.processingTimeMs,
        modelPrediction: result.modelPrediction
          ? {
              upsert: {
                create: {
                  fraudProbability: result.modelPrediction.fraudProbability,
                  modelVersion: result.modelPrediction.modelVersion,
                  topFeatures: result.modelPrediction.topFeatures as unknown as Prisma.InputJsonValue,
                  latencyMs: result.modelPrediction.latencyMs
                },
                update: {
                  fraudProbability: result.modelPrediction.fraudProbability,
                  modelVersion: result.modelPrediction.modelVersion,
                  topFeatures: result.modelPrediction.topFeatures as unknown as Prisma.InputJsonValue,
                  latencyMs: result.modelPrediction.latencyMs
                }
              }
            }
          : undefined
      }
    });
    await this.prisma.fraudRuleEvaluation.deleteMany({ where: { transactionId: result.transactionId } });
    const evaluableRules = result.triggeredRules.filter((rule) => rule.ruleId && !rule.ruleId.startsWith('rule-'));
    if (evaluableRules.length) {
      await this.prisma.fraudRuleEvaluation.createMany({
        data: evaluableRules.map((rule) => ({
          transactionId: result.transactionId,
          fraudRuleId: rule.ruleId,
          score: rule.score,
          reason: rule.reason
        }))
      });
    }
    return saved;
  }

  private async enrich(transaction: Prisma.TransactionGetPayload<{ include: { customer: { include: { user: true; profile: true } }; senderAccount: true } }>): Promise<EnrichedTransactionFeatures> {
    const amountMinor = Number(transaction.amount);
    const profile = transaction.customer.profile;
    const average = Number(profile?.averageTransactionAmount ?? 4000000);
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since5m = new Date(Date.now() - 5 * 60 * 1000);
    const [recent1m, recent5m, recent1h, daily, beneficiary, device, blacklist, watchlist, alerts, redisVelocity] = await Promise.all([
      this.prisma.transaction.count({ where: { customerId: transaction.customerId, createdAt: { gte: new Date(Date.now() - 60 * 1000) } } }),
      this.prisma.transaction.count({ where: { customerId: transaction.customerId, createdAt: { gte: since5m } } }),
      this.prisma.transaction.count({ where: { customerId: transaction.customerId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } }),
      this.prisma.transaction.aggregate({ where: { customerId: transaction.customerId, createdAt: { gte: since24h } }, _sum: { amount: true } }),
      this.prisma.beneficiary.findUnique({ where: { customerId_accountNumber: { customerId: transaction.customerId, accountNumber: transaction.receiverAccountNumber } } }),
      this.prisma.device.findUnique({ where: { userId_deviceId: { userId: transaction.customer.userId, deviceId: transaction.deviceId ?? 'browser-demo' } } }),
      this.prisma.blacklistEntry.findUnique({ where: { value: transaction.receiverAccountNumber } }),
      this.prisma.watchlistEntry.findUnique({ where: { value: transaction.receiverAccountNumber } }),
      this.prisma.fraudAlert.count({ where: { customerId: transaction.customerId } }),
      this.velocity.record({
        customerId: transaction.customerId,
        deviceId: transaction.deviceId,
        receiverAccountNumber: transaction.receiverAccountNumber,
        amountMinor
      })
    ]);
    const hour = transaction.createdAt.getHours();
    return {
      amountMinor,
      averageTransactionAmountMinor: average,
      amountRatio: amountMinor / Math.max(average, 1),
      transactionsLast1Minute: Math.max(recent1m, redisVelocity?.transactionsLast1Minute ?? 0),
      transactionsLast5Minutes: Math.max(recent5m, redisVelocity?.transactionsLast5Minutes ?? 0),
      transactionsLast1Hour: Math.max(recent1h, redisVelocity?.transactionsLast1Hour ?? 0),
      totalAmountLast24HoursMinor: Math.max(Number(daily._sum.amount ?? 0) + amountMinor, redisVelocity?.totalAmountLast24HoursMinor ?? 0),
      isNewDevice: !device || !device.trusted,
      deviceAgeDays: device ? Math.floor((Date.now() - device.firstSeenAt.getTime()) / 86400000) : 0,
      failedLoginCountLast1Hour: transaction.deviceId?.includes('failed') ? 3 : 0,
      isNewBeneficiary: !beneficiary,
      beneficiaryTransactionCount: beneficiary?.transactionCount ?? 0,
      isReceiverBlacklisted: Boolean(blacklist),
      isReceiverWatchlisted: Boolean(watchlist),
      receiverRiskScore: blacklist?.riskScore ?? watchlist?.riskScore ?? 0,
      isUnusualTime: hour < (profile?.typicalStartHour ?? 7) || hour > (profile?.typicalEndHour ?? 23),
      distanceFromLastLocationKm: transaction.city === 'Da Nang' ? 650 : 10,
      timeSinceLastTransactionSeconds: recent5m > 0 ? 60 : 3600,
      accountAgeDays: Math.floor((Date.now() - transaction.senderAccount.createdAt.getTime()) / 86400000),
      customerPreviousAlertCount: alerts,
      deviceCustomerCountLast1Hour: Math.max(transaction.deviceId?.includes('shared') ? 3 : 1, redisVelocity?.deviceCustomerCountLast1Hour ?? 0)
    };
  }

  private analyzeBehavior(features: EnrichedTransactionFeatures) {
    const anomalies: Array<{ type: string; score: number; description: string }> = [];
    if (features.amountRatio >= 5) anomalies.push({ type: 'AMOUNT', score: 25, description: 'Amount is far above the customer baseline.' });
    if (features.transactionsLast5Minutes > 5) anomalies.push({ type: 'FREQUENCY', score: 20, description: 'Recent transaction frequency is abnormal.' });
    if (features.isNewDevice) anomalies.push({ type: 'DEVICE', score: 15, description: 'Device is not trusted for this customer.' });
    if (features.isNewBeneficiary) anomalies.push({ type: 'BENEFICIARY', score: 15, description: 'Receiver is a new beneficiary.' });
    if (features.isUnusualTime) anomalies.push({ type: 'TIME', score: 10, description: 'Transaction happened outside the usual time window.' });
    return { score: clampScore(anomalies.reduce((sum, item) => sum + item.score, 0)), anomalies };
  }

  private async predictWithTimeout(transactionId: string, features: EnrichedTransactionFeatures) {
    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 500);
    try {
      const response = await fetch(`${process.env.ML_SERVICE_URL ?? 'http://localhost:8000'}/predict`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ transactionId, features }),
        signal: controller.signal
      });
      const json = (await response.json()) as {
        fraudProbability: number;
        modelVersion: string;
        topFeatures?: Array<{ feature: string; importance: number }>;
      };
      return {
        score: clampScore(json.fraudProbability * 100),
        fraudProbability: json.fraudProbability,
        modelVersion: json.modelVersion,
        topFeatures: json.topFeatures ?? [],
        latencyMs: Date.now() - started
      };
    } catch {
      this.logger.warn(`ML fallback used for ${transactionId}`);
      const score = clampScore(features.receiverRiskScore * 0.6 + features.amountRatio * 4);
      return {
        score,
        fraudProbability: score / 100,
        modelVersion: 'fallback-rules-v1',
        topFeatures: [
          { feature: 'receiverRiskScore', importance: Number((features.receiverRiskScore / 100).toFixed(4)) },
          { feature: 'amountRatio', importance: Number(Math.min(features.amountRatio / 20, 1).toFixed(4)) }
        ],
        latencyMs: Date.now() - started
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  private level(score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (score <= 29) return 'LOW';
    if (score <= 59) return 'MEDIUM';
    if (score <= 79) return 'HIGH';
    return 'CRITICAL';
  }

  private decide(score: number, hardBlock: boolean, accountLocked: boolean): 'APPROVE' | 'REQUIRE_OTP' | 'HOLD' | 'BLOCK' {
    if (hardBlock || accountLocked) return 'BLOCK';
    if (score <= 29) return 'APPROVE';
    if (score <= 59) return 'REQUIRE_OTP';
    if (score <= 79) return 'HOLD';
    return 'BLOCK';
  }
}
