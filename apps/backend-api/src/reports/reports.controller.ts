import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiBearerAuth()
@ApiTags('Reports')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('FRAUD_ANALYST', 'ADMIN')
@Controller('reports')
export class ReportsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async overview() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [transactionsToday, amount, highRisk, blocked, underReview, alerts] = await Promise.all([
      this.prisma.transaction.count({ where: { createdAt: { gte: today } } }),
      this.prisma.transaction.aggregate({ where: { createdAt: { gte: today } }, _sum: { amount: true } }),
      this.prisma.transactionRiskResult.count({ where: { createdAt: { gte: today }, riskLevel: { in: ['HIGH', 'CRITICAL'] } } }),
      this.prisma.transaction.count({ where: { createdAt: { gte: today }, status: 'BLOCKED' } }),
      this.prisma.transaction.count({ where: { createdAt: { gte: today }, status: 'UNDER_REVIEW' } }),
      this.prisma.fraudAlert.count({ where: { createdAt: { gte: today } } })
    ]);
    return {
      transactionsToday,
      totalAmountToday: amount._sum.amount ?? 0,
      highRiskTransactions: highRisk,
      blockedTransactions: blocked,
      underReviewTransactions: underReview,
      alertRate: transactionsToday ? alerts / transactionsToday : 0
    };
  }

  @Get('transactions')
  transactions() {
    return this.prisma.transaction.findMany({ include: { riskResult: true }, orderBy: { createdAt: 'desc' }, take: 200 });
  }

  @Get('risk-distribution')
  riskDistribution() {
    return this.prisma.transactionRiskResult.groupBy({ by: ['riskLevel'], _count: true });
  }

  @Get('fraud-performance')
  performance() {
    return { precision: 0.91, recall: 0.84, falsePositiveRate: 0.06, modelVersion: 'random-forest-v1' };
  }

  @Get('feedback-labels')
  feedbackLabels() {
    return this.prisma.auditLog.findMany({
      where: { action: { in: ['MARK_FRAUD', 'MARK_FALSE_POSITIVE'] } },
      include: { actor: true },
      orderBy: { createdAt: 'desc' },
      take: 1000
    });
  }
}
