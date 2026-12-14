import { bankDetails, configured, response } from '../../../lib/order-server.mjs';

export function GET() {
  return response({ enabled: configured(), bankEnabled: Boolean(bankDetails()) });
}
