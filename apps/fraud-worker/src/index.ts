import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null
});
export const fraudQueue = new Queue('fraud-evaluation', { connection });

async function processFraudJob(data: { transactionId?: string }) {
  if (!data.transactionId) throw new Error('Missing transactionId');

  const backendUrl = process.env.BACKEND_API_URL ?? 'http://localhost:4000/api';
  const secret = process.env.FRAUD_WORKER_SECRET;
  if (!secret) throw new Error('FRAUD_WORKER_SECRET is required');

  const response = await fetch(`${backendUrl}/transactions/internal/process-fraud/${data.transactionId}`, {
    method: 'POST',
    headers: { 'x-fraud-worker-secret': secret }
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Backend fraud processing failed status=${response.status} body=${body.slice(0, 300)}`);
  }

  return response.json();
}

new Worker(
  'fraud-evaluation',
  async (job) => {
    console.log(JSON.stringify({ event: 'fraud.job.received', jobId: job.id, data: job.data }));
    const result = await processFraudJob(job.data);
    console.log(JSON.stringify({ event: 'fraud.job.completed', jobId: job.id, transactionId: job.data.transactionId }));
    return result;
  },
  { connection, concurrency: Number(process.env.FRAUD_WORKER_CONCURRENCY ?? 10) }
);

console.log('fraud-worker started');
