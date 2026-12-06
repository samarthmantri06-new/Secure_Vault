import { loadConfig } from './config/env.js';
import { createPool } from './db/pool.js';
import { ensureSchema } from './db/schema.js';
import { createUserRepo } from './db/userRepo.js';
import { createVaultRepo } from './db/vaultRepo.js';
import { createAccessRepo } from './db/accessRepo.js';
import { createHistoryRepo } from './db/historyRepo.js';
import { createNodeRouter } from './storage/nodeRouter.js';
import { createApp } from './app.js';

async function start() {
  const config = loadConfig();
  const pool = createPool(config.databaseUrl);
  await ensureSchema(pool);

  const app = createApp({
    config,
    userRepo: createUserRepo(pool),
    vaultRepo: createVaultRepo(pool),
    accessRepo: createAccessRepo(pool),
    historyRepo: createHistoryRepo(pool),
    nodeRouter: createNodeRouter(config),
  });

  app.listen(config.port, () => {
    console.log(`SecureVault v2 running at http://127.0.0.1:${config.port} (storage=${config.storageMode})`);
  });
}

start().catch((err) => {
  console.error('Failed to start SecureVault:', err);
  process.exit(1);
});
