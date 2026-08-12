import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { FraudService } from './fraud.service';
import { PrismaService } from '../prisma/prisma.service';

@ApiBearerAuth()
@ApiTags('Fraud evaluation')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('FRAUD_ANALYST', 'ADMIN')
@Controller('fraud')
export class FraudController {
  constructor(
    private readonly fraud: FraudService,
    private readonly prisma: PrismaService
  ) {}

  @Post('evaluate/:transactionId')
  evaluate(@Param('transactionId') transactionId: string) {
    return this.fraud.evaluate(transactionId);
  }

  @Get('results/:transactionId')
  result(@Param('transactionId') transactionId: string) {
    return this.prisma.transactionRiskResult.findUnique({
      where: { transactionId },
      include: { modelPrediction: true, transaction: { include: { evaluations: { include: { rule: true } } } } }
    });
  }
}
