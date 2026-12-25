import { env, requireEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

/** Temporary version: connects MongoDB and starts the API. The daily-check scheduler comes in a later commit. */
export async function start({ mongoUri = env.mongoUri } = {}) {
  if (mongoUri === env.mongoUri) requireEnv();
  await connectDB(mongoUri);
  const app = createApp();
  return app.listen(env.port, () => console.log(`[api] MedSync API listening on http://localhost:${env.port}/api`));
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) start().catch((err) => { console.error(`[startup] ${err.message}`); process.exit(1); });
