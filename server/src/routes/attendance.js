import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../auth.js';
import { wrap, isDate } from '../utils.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['present', 'absent', 'excused'];

// R-07: giáo viên/trợ giảng chỉ thấy lớp mình dạy; admin thấy tất cả
async function canAccess(user, classId, date) {
  if (user.role === 'admin') return true;
  const [substitutions] = await pool.query(
    `SELECT substitute_user_id FROM class_sessions
     WHERE class_id = ? AND session_date = ?`,
    [classId, date]);
  if (substitutions[0]?.substitute_user_id !== null
    && substitutions[0]?.substitute_user_id !== undefined) {
    return Number(substitutions[0].substitute_user_id) === Number(user.id);
  }
  const [rows] = await pool.query('SELECT 1 FROM class_staff WHERE class_id = ? AND user_id = ?', [classId, user.id]);
  return rows.length > 0;
}

router.get('/classes', wrap(async (req, res) => {
  const sql = req.user.role === 'admin'
    ? 'SELECT id, name, schedule FROM classes ORDER BY id'
    : `SELECT c.id, c.name, c.schedule FROM classes c
       JOIN class_staff s ON s.class_id = c.id WHERE s.user_id = ? ORDER BY c.id`;
  const [rows] = await pool.query(sql, req.user.role === 'admin' ? [] : [req.user.id]);
  res.json(rows);
}));

// Danh sách học sinh của lớp kèm trạng thái đã ghi (nếu có) trong ngày
router.get('/classes/:id', wrap(async (req, res) => {
  const date = req.query.date;
  if (!isDate(date)) return res.status(400).json({ error: 'Ngày không hợp lệ' });
  if (!(await canAccess(req.user, req.params.id, date))) return res.status(403).json({ error: 'Bạn không phụ trách lớp này' });
  const [students] = await pool.query(
    `SELECT s.id, s.full_name, a.status FROM students s
     LEFT JOIN attendance a ON a.student_id = s.id AND a.class_id = s.class_id AND a.period_date = ?
     WHERE s.class_id = ? ORDER BY s.full_name`, [date, req.params.id]);
  res.json({ students, recorded: students.length > 0 && students.every((s) => s.status) });
}));

// Ghi điểm danh một buổi. Gọi lại cho cùng ngày = sửa điểm danh (UC-04).
router.put('/classes/:id', wrap(async (req, res) => {
  const { date, entries } = req.body || {};
  if (!isDate(date)) return res.status(400).json({ error: 'Ngày không hợp lệ' });
  if (!Array.isArray(entries)) return res.status(400).json({ error: 'Thiếu danh sách điểm danh' });
  if (!(await canAccess(req.user, req.params.id, date))) return res.status(403).json({ error: 'Bạn không phụ trách lớp này' });

  const [enrolled] = await pool.query('SELECT id FROM students WHERE class_id = ?', [req.params.id]);
  const ids = new Set(enrolled.map((r) => r.id));
  const map = new Map(entries.map((e) => [Number(e.student_id), e.status]));
  // Giả định AS-02: mỗi học sinh trong lớp phải có một trạng thái hợp lệ
  const missing = [...ids].filter((id) => !STATUSES.includes(map.get(id)));
  if (missing.length) return res.status(400).json({ error: `Còn ${missing.length} học sinh chưa được đánh dấu` });

  const values = [...ids].map((id) => [req.params.id, id, date, map.get(id), req.user.id]);
  await pool.query(
    `INSERT INTO attendance (class_id, student_id, period_date, status, recorded_by) VALUES ?
     ON DUPLICATE KEY UPDATE status = VALUES(status), recorded_by = VALUES(recorded_by)`, [values]);
  res.json({ ok: true, count: values.length });
}));

export default router;
