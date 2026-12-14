import { bankDetails, configured, database, response } from '../../../lib/order-server.mjs';
import { createReadinessCheck } from '../../../lib/checkout-readiness.mjs';
import { safeErrorDetails } from '../../../lib/order-diagnostics.mjs';

const databaseReady = createReadinessCheck(
  async () => (await database()).command({ ping: 1 }),
  (error) => console.error('Checkout readiness failure', safeErrorDetails(error)),
);

export async function GET() {
  const enabled = configured() && await databaseReady();
  return response({ enabled, bankEnabled: enabled && Boolean(bankDetails()) });
}
