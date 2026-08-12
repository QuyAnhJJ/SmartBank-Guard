import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

export interface VelocitySnapshot {
  transactionsLast1Minute: number;
  transactionsLast5Minutes: number;
  transactionsLast1Hour: number;
  totalAmountLast24HoursMinor: number;
  deviceCustomerCountLast1Hour: number;
}

@Injectable()
export class RedisVelocityService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisVelocityService.name);
  private readonly redis?: Redis;

  constructor() {
    const url = process.env.REDIS_URL;
    if (url) {
      this.redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false });
    }
  }

  async onModuleDestroy() {
    await this.redis?.quit().catch(() => undefined);
  }

  async record(input: { customerId: string; deviceId?: string | null; receiverAccountNumber: string; amountMinor: number }): Promise<VelocitySnapshot | null> {
    if (!this.redis) return null;
    try {
      if (this.redis.status === 'wait') await this.redis.connect();
      const customer1m = `fraud:customer:${input.customerId}:transactions:1m`;
      const customer5m = `fraud:customer:${input.customerId}:transactions:5m`;
      const customer1h = `fraud:customer:${input.customerId}:transactions:1h`;
      const amount24h = `fraud:customer:${input.customerId}:amount:24h`;
      const deviceCustomers = `fraud:device:${input.deviceId ?? 'unknown'}:customers:1h`;
      const receiverSenders = `fraud:receiver:${input.receiverAccountNumber}:senders:24h`;

      const pipeline = this.redis.multi();
      pipeline.incr(customer1m).expire(customer1m, 60);
      pipeline.incr(customer5m).expire(customer5m, 300);
      pipeline.incr(customer1h).expire(customer1h, 3600);
      pipeline.incrby(amount24h, input.amountMinor).expire(amount24h, 86400);
      pipeline.sadd(deviceCustomers, input.customerId).expire(deviceCustomers, 3600);
      pipeline.sadd(receiverSenders, input.customerId).expire(receiverSenders, 86400);
      await pipeline.exec();

      const [oneMinute, fiveMinutes, oneHour, amount, deviceCustomerCount] = await Promise.all([
        this.redis.get(customer1m),
        this.redis.get(customer5m),
        this.redis.get(customer1h),
        this.redis.get(amount24h),
        this.redis.scard(deviceCustomers)
      ]);

      return {
        transactionsLast1Minute: Number(oneMinute ?? 0),
        transactionsLast5Minutes: Number(fiveMinutes ?? 0),
        transactionsLast1Hour: Number(oneHour ?? 0),
        totalAmountLast24HoursMinor: Number(amount ?? 0),
        deviceCustomerCountLast1Hour: deviceCustomerCount
      };
    } catch (error) {
      this.logger.warn(`Redis velocity fallback used: ${error instanceof Error ? error.message : 'unknown error'}`);
      return null;
    }
  }
}
