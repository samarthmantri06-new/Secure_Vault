import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../auth/requireAuth.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const upload = multer({ storage: multer.memoryStorage(), limits: { files: 5, fileSize: 15 * 1024 * 1024 } });

export function createShardRoutes({ vaultRepo, accessRepo, historyRepo, nodeRouter }) {
  const router = Router();

  router.post('/', requireAuth, upload.array('shards', 5), async (req, res, next) => {
    try {
      const vaultId = (req.body?.vaultId || '').trim();
      const label = (req.body?.label || '').trim().slice(0, 120);
      if (!UUID_RE.test(vaultId)) {
        return res.status(400).json({ error: 'Invalid vaultId UUID' });
      }
      if (!req.files || req.files.length !== 5) {
        return res.status(400).json({ error: 'Exactly 5 shard PNG files are required' });
      }

      const buffers = req.files.map((f) => f.buffer);
      await vaultRepo.createVault(vaultId, req.session.userId, label);
      await nodeRouter.saveShards(vaultId, buffers);
      await historyRepo.record(req.session.userId, vaultId, 'Encrypt', label || 'encrypted.enc');

      return res.status(201).json({ vaultId });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:vaultId', requireAuth, async (req, res, next) => {
    try {
      const { vaultId } = req.params;
      if (!UUID_RE.test(vaultId)) {
        return res.status(400).json({ error: 'Invalid vaultId UUID' });
      }
      const allowed = await accessRepo.canUserAccessVault(vaultId, req.session.userId);
      if (!allowed) {
        return res.status(403).json({
          error: `Access denied for vault ${vaultId} (signed in as ${req.session.username})`,
        });
      }
      const shards = await nodeRouter.fetchShards(vaultId);
      return res.json({ vaultId, shards });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
