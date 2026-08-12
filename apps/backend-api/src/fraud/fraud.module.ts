import { Module } from '@nestjs/common';
import { FraudController } from './fraud.controller';
import { FraudQueueService } from './fraud-queue.service';
import { FraudService } from './fraud.service';
import { RedisVelocityService } from './redis-velocity.service';

@Module({
  controllers: [FraudController],
  providers: [FraudService, FraudQueueService, RedisVelocityService],
  exports: [FraudService, FraudQueueService, RedisVelocityService]
})
export class FraudModule {}
