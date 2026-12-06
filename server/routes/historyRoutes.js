import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth.js';

export function createHistoryRoutes({ historyRepo, accessRepo }) {
  const router = Router();

  router.get('/history', requireAuth, async (req, res, next) => {
    try {
      const items = await historyRepo.listForUser(req.session.userId);
      return res.json({ history: items });
    } catch (err) {
      next(err);
    }
  });

  router.post('/history/decrypt', requireAuth, async (req, res, next) => {
    try {
      const { vaultId, filename } = req.body || {};
      if (!vaultId || !filename) {
        return res.status(400).json({ error: 'vaultId and filename are required' });
      }
      const allowed = await accessRepo.canUserAccessVault(vaultId, req.session.userId);
      if (!allowed) {
        return res.status(403).json({ error: 'Access denied' });
      }
      await historyRepo.record(req.session.userId, vaultId, 'Decrypt', String(filename).slice(0, 200));
      return res.status(201).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/profile', requireAuth, async (req, res, next) => {
    try {
      const counts = await historyRepo.countByAction(req.session.userId);
      const recent = await historyRepo.listForUser(req.session.userId, 14);
      return res.json({
        username: req.session.username,
        encryptCount: counts.encrypt_count,
        decryptCount: counts.decrypt_count,
        recent,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
