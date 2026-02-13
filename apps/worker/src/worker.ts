import path from 'path';
import { NativeConnection, Worker, bundleWorkflowCode } from '@temporalio/worker';
import * as activities from './activities';

const RETRY_DELAY_MS = 5000;
type NativeConn = Awaited<ReturnType<typeof NativeConnection.connect>>;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectWithRetry(address: string): Promise<NativeConn> {
  for (;;) {
    try {
      return await NativeConnection.connect({ address });
    } catch {
      console.warn(`[worker] Temporal server at ${address} not ready. Retrying in ${RETRY_DELAY_MS / 1000}s...`);
      await delay(RETRY_DELAY_MS);
    }
  }
}

async function run() {
  const address = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
  const namespace = process.env.TEMPORAL_NAMESPACE || 'default';
  const taskQueue = process.env.TEMPORAL_TASK_QUEUE || 'email-cadence';

  const connection = await connectWithRetry(address);
  console.log(`[worker] Connected to Temporal at ${address}. Starting worker...`);

  const workflowBundle = await bundleWorkflowCode({
    workflowsPath: path.join(__dirname, 'workflows', 'index.js'),
  });

  const worker = await Worker.create({
    workflowBundle,
    activities,
    taskQueue,
    connection,
    namespace,
  });

  await worker.run();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
