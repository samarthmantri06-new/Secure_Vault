import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth.js';

export function createVaultRoutes({ vaultRepo, nodeRouter }) {
  const router = Router();

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const vaults = await vaultRepo.listOwnedByUser(req.session.userId);
      return res.json({ vaults });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:vaultId', requireAuth, async (req, res, next) => {
    try {
      const { vaultId } = req.params;
      const vault = await vaultRepo.findById(vaultId);
      if (!vault) {
        return res.status(404).json({ error: 'Vault not found' });
      }
      if (vault.owner_id !== req.session.userId) {
        return res.status(403).json({ error: 'Only the vault owner can delete this vault' });
      }

      await nodeRouter.deleteShards(vaultId);
      await vaultRepo.deleteVault(vaultId, req.session.userId);
      return res.json({ deleted: true, vaultId });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
