import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

@Module({
  imports: [TransactionsModule],
  controllers: [AlertsController],
  providers: [AlertsService]
})
export class AlertsModule {}
