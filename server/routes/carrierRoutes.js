import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth.js';
import { pickRandomCarriers } from '../storage/carrierPool.js';

export function createCarrierRoutes({ photosDir }) {
  const router = Router();

  router.get('/random', requireAuth, async (req, res, next) => {
    try {
      const carriers = await pickRandomCarriers(photosDir, 5);
      return res.json({ carriers });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
