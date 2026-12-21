import { Router } from 'express';
import { pool } from '../db.js';
import { wrap, isEmail, text } from '../utils.js';

const router = Router();

// Danh sách lớp + điểm đánh giá trung bình
router.get('/classes', wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT c.id, c.name, c.teacher_name, c.schedule, c.fee_per_session AS fee, LEFT(c.description, 140) AS summary FROM classes c ORDER BY c.id');
  res.json(rows);
}));

// Trang nội dung theo mã
router.get('/classes/:id', wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT c.id, c.name, c.teacher_name, c.schedule, c.fee_per_session AS fee, c.description, c.gallery_columns FROM classes c WHERE c.id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  res.json(rows[0]);
}));

router.get('/classes/:id/images', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Mã lớp không hợp lệ' });
  const [[cls]] = await pool.query('SELECT id FROM classes WHERE id = ?', [classId]);
  if (!cls) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const [images] = await pool.query(
    'SELECT id FROM class_page_images WHERE class_id = ? ORDER BY id', [classId]);
  res.json(images.map((image) => ({
    id: image.id,
    url: `/api/classes/${classId}/images/${image.id}`,
  })));
}));

router.get('/classes/:id/images/:imageId', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  if (!Number.isInteger(classId) || classId < 1 || !Number.isInteger(imageId) || imageId < 1) {
    return res.status(400).json({ error: 'Mã ảnh không hợp lệ' });
  }
  const [[image]] = await pool.query(
    'SELECT mime_type, image_data FROM class_page_images WHERE id = ? AND class_id = ?',
    [imageId, classId]);
  if (!image) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
  res.set('Content-Type', image.mime_type);
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(image.image_data);
}));

router.post('/classes/:id/enrollment-requests', wrap(async (req, res) => {
  const studentName = text(req.body?.student_name, 100);
  const age = Number(req.body?.age);
  const parentName = text(req.body?.parent_name, 100);
  const parentPhone = text(req.body?.parent_phone, 20);
  const phoneDigits = parentPhone.replace(/\D/g, '');
  if (!studentName || !parentName || !parentPhone) {
    return res.status(400).json({ error: 'Nhập tên, tuổi học sinh, tên bố/mẹ và số điện thoại' });
  }
  if (!Number.isInteger(age) || age < 1 || age > 100) return res.status(400).json({ error: 'Tuổi học sinh phải từ 1 đến 100' });
  if (!/^\+?[0-9\s()-]+$/.test(parentPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return res.status(400).json({ error: 'Số điện thoại không hợp lệ' });
  }
  const [[cls]] = await pool.query('SELECT id FROM classes WHERE id = ?', [req.params.id]);
  if (!cls) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  await pool.query(
    'INSERT INTO enrollment_requests (class_id, student_name, age, parent_name, parent_phone) VALUES (?,?,?,?,?)',
    [cls.id, studentName, age, parentName, parentPhone]);
  res.status(201).json({ ok: true });
}));

router.get('/classes/:id/comments', wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, author_name, content, rating, created_at FROM comments WHERE class_id = ? ORDER BY id DESC', [req.params.id]);
  res.json(rows);
}));

// Gửi bình luận + đánh giá (hiển thị công khai ngay). Email không trả ra ngoài.
router.post('/classes/:id/comments', wrap(async (req, res) => {
  const name = text(req.body?.name, 100);
  const email = text(req.body?.email, 150);
  const content = text(req.body?.content, 2000);
  const rating = Number(req.body?.rating);
  if (!name || !content) return res.status(400).json({ error: 'Nhập tên và nội dung bình luận' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Email không hợp lệ' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Chọn điểm đánh giá từ 1 đến 5' });
  const [[cls]] = await pool.query('SELECT id FROM classes WHERE id = ?', [req.params.id]);
  if (!cls) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const [r] = await pool.query('INSERT INTO comments (class_id, author_name, email, content, rating) VALUES (?,?,?,?,?)',
    [cls.id, name, email, content, rating]);
  const [[row]] = await pool.query('SELECT id, author_name, content, rating, created_at FROM comments WHERE id = ?', [r.insertId]);
  res.status(201).json(row);
}));

// Lớp được quảng cáo trong popup
router.get('/promo', wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, schedule, fee_per_session AS fee, LEFT(description, 200) AS summary FROM classes WHERE is_promoted = 1 LIMIT 1');
  res.json(rows[0] || null);
}));

router.post('/contacts', wrap(async (req, res) => {
  const name = text(req.body?.name, 100);
  const email = text(req.body?.email, 150);
  const message = text(req.body?.message, 3000);
  if (!name || !message) return res.status(400).json({ error: 'Nhập tên và nội dung ý kiến' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Email không hợp lệ' });
  await pool.query('INSERT INTO contacts (name, email, message) VALUES (?,?,?)', [name, email, message]);
  res.status(201).json({ ok: true });
}));

// Đếm lượt xem toàn website
router.post('/stats/view', wrap(async (req, res) => {
  await pool.query('UPDATE site_stats SET total_views = total_views + 1 WHERE id = 1');
  res.json({ ok: true });
}));

export default router;
