import crypto from 'node:crypto';
import { pool } from './db.js';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export async function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Bạn cần đăng nhập' });
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.full_name, u.role FROM sessions s
       JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > NOW()`, [token]);
    if (!rows[0]) return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn' });
    req.user = rows[0];
    req.token = token;
    next();
  } catch (e) { next(e); }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Chỉ quản trị viên được phép' });
  next();
}
