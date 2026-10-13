import 'dotenv/config';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { app } from './app.js';

if (!process.env.DATABASE_URL) {
  config({
    path: resolve(process.cwd(), '..', '..', 'packages', 'database', '.env'),
  });
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be configured before starting the API');
}
if (
  !process.env.NEXUS_SESSION_SECRET ||
  Buffer.byteLength(process.env.NEXUS_SESSION_SECRET) < 32
) {
  throw new Error(
    'NEXUS_SESSION_SECRET must be configured with at least 32 random bytes',
  );
}

const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

app.listen(port, () => {
  console.log(`NEXUS API listening on http://localhost:${port}`);
});
