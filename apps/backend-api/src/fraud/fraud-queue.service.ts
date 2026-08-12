import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue, type JobsOptions } from 'bullmq';
import IORedis from 'ioredis';

export interface FraudEvaluationJob {
  transactionId: string;
  actorUserId: string;
  requestedAt: string;
}

@Injectable()
export class FraudQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(FraudQueueService.name);
  private readonly queue?: Queue<FraudEvaluationJob>;
  private readonly connection?: IORedis;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) return;

    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue<FraudEvaluationJob>('fraud-evaluation', { connection: this.connection });
  }

  get enabled() {
    return Boolean(this.queue) && process.env.FRAUD_ASYNC_ENABLED !== 'false';
  }

  async enqueue(input: { transactionId: string; actorUserId: string }) {
    if (!this.queue || !this.enabled) return false;

    const options: JobsOptions = {
      jobId: input.transactionId,
      attempts: 5,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: { age: 86400, count: 5000 },
      removeOnFail: { age: 604800, count: 5000 }
    };

    await this.queue.add(
      'evaluate',
      { transactionId: input.transactionId, actorUserId: input.actorUserId, requestedAt: new Date().toISOString() },
      options
    );
    this.logger.debug(`queued fraud evaluation ${input.transactionId}`);
    return true;
  }

  async onModuleDestroy() {
    await this.queue?.close().catch(() => undefined);
    await this.connection?.quit().catch(() => undefined);
  }
}
