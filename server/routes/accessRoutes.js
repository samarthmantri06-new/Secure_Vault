import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth.js';

export function createAccessRoutes({ vaultRepo, accessRepo, userRepo }) {
  const router = Router();

  async function assertOwner(req, res) {
    const vault = await vaultRepo.findById(req.params.vaultId);
    if (!vault) {
      res.status(404).json({ error: 'Vault not found' });
      return null;
    }
    if (vault.owner_id !== req.session.userId) {
      res.status(403).json({ error: 'Only the vault owner can manage access' });
      return null;
    }
    return vault;
  }

  router.get('/:vaultId/access', requireAuth, async (req, res, next) => {
    try {
      const vault = await assertOwner(req, res);
      if (!vault) return;
      const allowedUsers = await accessRepo.listAllowedUsers(vault.vault_id);
      return res.json({ vaultId: vault.vault_id, allowedUsers });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:vaultId/access', requireAuth, async (req, res, next) => {
    try {
      const vault = await assertOwner(req, res);
      if (!vault) return;

      const targetUsername = (req.body?.username || '').trim();
      const targetUser = await userRepo.findByUsername(targetUsername);
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }
      if (targetUser.id === req.session.userId) {
        return res.status(400).json({ error: 'Owner already has access' });
      }

      await accessRepo.grantAccess(vault.vault_id, targetUser.id, req.session.userId);
      return res.status(201).json({ vaultId: vault.vault_id, userId: targetUser.id, username: targetUser.username });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:vaultId/access/:userId', requireAuth, async (req, res, next) => {
    try {
      const vault = await assertOwner(req, res);
      if (!vault) return;

      const targetUserId = Number(req.params.userId);
      if (!Number.isInteger(targetUserId)) {
        return res.status(400).json({ error: 'Invalid userId' });
      }
      const revoked = await accessRepo.revokeAccess(vault.vault_id, targetUserId);
      return res.json({ revoked, vaultId: vault.vault_id, userId: targetUserId });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
