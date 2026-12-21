// Tạo tài khoản mẫu: admin/admin123, giaovien1/gv123, trogiang1/tg123
import { pool } from './db.js';
import { hashPassword } from './auth.js';

const users = [
  ['admin', 'admin123', 'Quản lý trung tâm', 'admin'],
  ['giaovienThai', 'gv1abc', 'Mr. Thai', 'user'],
  ['giaovienBinh', 'gv2abc', 'Ms. Binh', 'user'],
  ['giaovienNhi', 'gv3abc', 'Mr. Nhi', 'user'],
  ['giaovienKhanh', 'gv4abc', 'Ms. Khanh', 'user'],
];
for (const [u, p, n, r] of users) {
  await pool.query(
    `INSERT INTO users (username, password_hash, full_name, role) VALUES (?,?,?,?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), full_name = VALUES(full_name), role = VALUES(role)`,
    [u, hashPassword(p), n, r]);
}
const id = async (u) => (await pool.query('SELECT id FROM users WHERE username = ?', [u]))[0][0].id;
const gv = await id('giaovien1'), tg = await id('trogiang1');
await pool.query('INSERT IGNORE INTO class_staff (class_id, user_id) VALUES (1,?),(2,?),(1,?),(3,?)', [gv, gv, tg, tg]);
console.log('Đã tạo tài khoản mẫu.');
await pool.end();
