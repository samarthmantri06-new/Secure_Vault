import express from 'express';
import path from 'node:path';
import { createSessionMiddleware } from './auth/sessionMiddleware.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createCarrierRoutes } from './routes/carrierRoutes.js';
import { createShardRoutes } from './routes/shardRoutes.js';
import { createVaultRoutes } from './routes/vaultRoutes.js';
import { createAccessRoutes } from './routes/accessRoutes.js';
import { createHistoryRoutes } from './routes/historyRoutes.js';

export function createApp({ config, userRepo, vaultRepo, accessRepo, historyRepo, nodeRouter }) {
  const app = express();

  app.use(express.json());
  app.use(createSessionMiddleware(config));

  app.use('/client', express.static(path.resolve('client')));
  app.use('/static', express.static(path.resolve('static')));
  app.use(express.static(path.resolve('public')));

  app.use('/api/auth', createAuthRoutes({ userRepo }));
  app.use('/api/carriers', createCarrierRoutes({ photosDir: config.photosDir }));
  app.use('/api/shards', createShardRoutes({ vaultRepo, accessRepo, historyRepo, nodeRouter }));
  app.use('/api/vaults', createVaultRoutes({ vaultRepo, nodeRouter }));
  app.use('/api/vaults', createAccessRoutes({ vaultRepo, accessRepo, userRepo }));
  app.use('/api', createHistoryRoutes({ historyRepo, accessRepo }));

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
