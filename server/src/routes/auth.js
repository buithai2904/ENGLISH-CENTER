import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { verifyPassword, requireAuth } from '../auth.js';
import { wrap } from '../utils.js';

const router = Router();

router.post('/login', wrap(async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Nhập tên đăng nhập và mật khẩu' });
  const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [String(username)]);
  const u = rows[0];
  if (!u || !verifyPassword(String(password), u.password_hash))
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?, DATE_ADD(NOW(), INTERVAL 7 DAY))', [token, u.id]);
  res.json({ token, user: { id: u.id, username: u.username, full_name: u.full_name, role: u.role } });
}));

router.post('/logout', requireAuth, wrap(async (req, res) => {
  await pool.query('DELETE FROM sessions WHERE token = ?', [req.token]);
  res.json({ ok: true });
}));

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

export default router;
