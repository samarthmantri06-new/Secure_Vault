import { Router } from 'express';
import { isValidUsername } from '../validators/usernameValidator.js';
import { isValidPassword } from '../validators/passwordValidator.js';
import { hashPassword } from '../auth/hashPassword.js';
import { verifyPassword } from '../auth/verifyPassword.js';

export function createAuthRoutes({ userRepo }) {
  const router = Router();

  router.post('/signup', async (req, res, next) => {
    try {
      const username = (req.body?.username || '').trim();
      const password = req.body?.password || '';
      const confirmPassword = req.body?.confirmPassword || '';

      if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Passwords do not match' });
      }
      if (!isValidUsername(username)) {
        return res.status(400).json({ error: 'Username must be 3-32 letters, numbers, or underscores' });
      }
      if (!isValidPassword(password)) {
        return res.status(400).json({ error: 'Password must be 8+ chars with uppercase, number, and symbol' });
      }

      const existing = await userRepo.findByUsername(username);
      if (existing) {
        return res.status(409).json({ error: 'Username is already taken' });
      }

      const passwordHash = await hashPassword(password);
      const user = await userRepo.createUser(username, passwordHash);
      return res.status(201).json({ id: user.id, username: user.username });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const username = (req.body?.username || '').trim();
      const password = req.body?.password || '';
      const user = await userRepo.findByUsername(username);
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
      req.session.userId = user.id;
      req.session.username = user.username;
      return res.json({ id: user.id, username: user.username });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  router.get('/me', (req, res) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    return res.json({ id: req.session.userId, username: req.session.username });
  });

  return router;
}
