import { Module } from '@nestjs/common';
import { FraudModule } from '../fraud/fraud.module';
import { OtpModule } from '../otp/otp.module';
import { TransactionsInternalController } from './transactions-internal.controller';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

@Module({
  imports: [FraudModule, OtpModule],
  controllers: [TransactionsController, TransactionsInternalController],
  providers: [TransactionsService],
  exports: [TransactionsService]
})
export class TransactionsModule {}
