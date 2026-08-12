import { Controller, Headers, Param, Post, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';

@ApiTags('Internal transaction processing')
@Controller('transactions/internal')
export class TransactionsInternalController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post('process-fraud/:id')
  processFraud(@Param('id') id: string, @Headers('x-fraud-worker-secret') secret: string | undefined) {
    const expected = process.env.FRAUD_WORKER_SECRET;
    if (!expected || secret !== expected) throw new UnauthorizedException();
    return this.transactions.processFraudEvaluation(id);
  }
}
