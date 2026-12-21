import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { wrap, text, monthRange } from '../utils.js';

const router = Router();
router.use(requireAuth, requireAdmin);
const MAX_CLASS_IMAGE_BYTES = 2 * 1024 * 1024;
const VALID_CLASS_IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const WEEKDAY_NAMES = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  7: 'Chủ nhật',
};

function validIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getIsoWeekday(value) {
  const weekday = new Date(`${value}T00:00:00.000Z`).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

function shiftDate(value, days) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function classScheduleFields(body) {
  const rawDays = Array.isArray(body?.days_of_week)
    ? body.days_of_week
    : body?.day_of_week === undefined ? [] : [body.day_of_week];
  const daysOfWeek = rawDays.map(Number);
  const startTime = body?.start_time;
  const endTime = body?.end_time;
  const roomNumber = Number(body?.room_number);
  if (!daysOfWeek.length || daysOfWeek.length > 7
    || daysOfWeek.some((day) => !Number.isInteger(day) || day < 1 || day > 7)
    || new Set(daysOfWeek).size !== daysOfWeek.length) {
    return { error: 'Chọn ít nhất một thứ học hợp lệ' };
  }
  if (typeof startTime !== 'string' || typeof endTime !== 'string'
    || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)
    || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime)
    || endTime <= startTime) {
    return { error: 'Giờ vào lớp và hết tiết không hợp lệ' };
  }
  if (!Number.isInteger(roomNumber) || roomNumber < 1 || roomNumber > 3) {
    return { error: 'Chọn phòng học từ 1 đến 3' };
  }
  const sortedDays = daysOfWeek.sort((a, b) => a - b);
  return {
    daysOfWeek: sortedDays,
    startTime,
    endTime,
    roomNumber,
    schedule: `${sortedDays.map((day) => WEEKDAY_NAMES[day]).join(', ')} ${startTime} - ${endTime}`,
  };
}

// Tổng quan: số view toàn website
router.get('/stats', wrap(async (req, res) => {
  const [[v]] = await pool.query('SELECT total_views FROM site_stats WHERE id = 1');
  const [[e]] = await pool.query("SELECT COUNT(*) AS n FROM enrollment_requests WHERE status = 'pending'");
  const [[m]] = await pool.query('SELECT COUNT(*) AS n FROM contacts');
  res.json({ total_views: Number(v.total_views), pending_enrollment_requests: e.n, contacts: m.n });
}));

router.get('/schedule', wrap(async (req, res) => {
  const requestedWeek = req.query.week;
  if (!validIsoDate(requestedWeek)) return res.status(400).json({ error: 'Ngày tuần không hợp lệ' });
  const weekStart = shiftDate(requestedWeek, 1 - getIsoWeekday(requestedWeek));
  const weekEnd = shiftDate(weekStart, 6);
  const [classes] = await pool.query(
    `SELECT id, name, teacher_name, day_of_week,
            TIME_FORMAT(start_time, '%H:%i') AS start_time,
            TIME_FORMAT(end_time, '%H:%i') AS end_time, room_number
     FROM classes ORDER BY day_of_week, start_time, name`);
  const [classDays] = await pool.query(
    'SELECT class_id, day_of_week FROM class_schedule_days ORDER BY class_id, day_of_week');
  const [classSessions] = await pool.query(
    `SELECT s.class_id, s.session_date, s.status, s.substitute_user_id,
            u.full_name AS substitute_teacher_name
     FROM class_sessions s
     LEFT JOIN users u ON u.id = s.substitute_user_id
     WHERE s.session_date >= ? AND s.session_date < DATE_ADD(?, INTERVAL 7 DAY)`,
    [weekStart, weekStart]);
  const daysByClass = new Map();
  for (const row of classDays) {
    const days = daysByClass.get(row.class_id) || [];
    days.push(Number(row.day_of_week));
    daysByClass.set(row.class_id, days);
  }
  const substitutionBySession = new Map(
    classSessions
      .filter((item) => item.substitute_user_id !== null)
      .map((item) => [`${item.class_id}:${item.session_date}`, item]),
  );
  const sessionByKey = new Map(
    classSessions.map((item) => [`${item.class_id}:${item.session_date}`, item]),
  );
  const scheduledClasses = classes.filter((item) => {
    const roomNumber = Number(item.room_number);
    const days = daysByClass.get(item.id) || [];
    return days.length > 0
      && item.start_time && item.end_time
      && item.room_number !== null && roomNumber >= 1 && roomNumber <= 3;
  });
  const sessions = scheduledClasses.flatMap((item) => (
    (daysByClass.get(item.id) || []).map((dayOfWeek) => {
      const sessionDate = shiftDate(weekStart, dayOfWeek - 1);
      const substitution = substitutionBySession.get(`${item.id}:${sessionDate}`);
      return {
        class_id: item.id,
        class_name: item.name,
        start_time: item.start_time,
        end_time: item.end_time,
        day_of_week: dayOfWeek,
        session_date: sessionDate,
        room_number: Number(item.room_number),
        teacher_name: item.teacher_name,
        substitute_teacher_id: substitution?.substitute_user_id || null,
        substitute_teacher_name: substitution?.substitute_teacher_name || '',
        status: sessionByKey.get(`${item.id}:${sessionDate}`)?.status || 'not_taught',
      };
    })
  ))
    .sort((a, b) => a.day_of_week - b.day_of_week
      || a.start_time.localeCompare(b.start_time)
      || a.class_name.localeCompare(b.class_name, 'vi'));

  res.json({
    week_start: weekStart,
    week_end: weekEnd,
    unscheduled_classes: classes.length - scheduledClasses.length,
    sessions,
  });
}));

router.put('/schedule/:classId/:sessionDate/substitution', wrap(async (req, res) => {
  const classId = Number(req.params.classId);
  const { sessionDate } = req.params;
  const rawTeacherId = req.body?.teacher_id;
  const teacherId = rawTeacherId === null || rawTeacherId === '' ? null : Number(rawTeacherId);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
  if (!validIsoDate(sessionDate)) return res.status(400).json({ error: 'Ngày học không hợp lệ' });
  if (teacherId !== null && (!Number.isInteger(teacherId) || teacherId < 1)) {
    return res.status(400).json({ error: 'Chọn giáo viên dạy thay hợp lệ' });
  }
  const [[classRow]] = await pool.query(
    'SELECT id, start_time, end_time, room_number FROM classes WHERE id = ?', [classId]);
  if (!classRow) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const roomNumber = Number(classRow.room_number);
  const dayOfWeek = getIsoWeekday(sessionDate);
  const [[classDay]] = await pool.query(
    'SELECT 1 FROM class_schedule_days WHERE class_id = ? AND day_of_week = ?',
    [classId, dayOfWeek]);
  if (!classDay || !classRow.start_time || !classRow.end_time
    || classRow.room_number === null || roomNumber < 1 || roomNumber > 3) {
    return res.status(400).json({ error: 'Ngày này không khớp với lịch học của lớp' });
  }
  if (teacherId === null) {
    await pool.query(
      'UPDATE class_sessions SET substitute_user_id = NULL, assigned_by = NULL WHERE class_id = ? AND session_date = ?',
      [classId, sessionDate]);
    return res.json({ ok: true });
  }
  const [[teacher]] = await pool.query(
    "SELECT id FROM users WHERE id = ? AND role = 'user'", [teacherId]);
  if (!teacher) return res.status(400).json({ error: 'Không tìm thấy giáo viên hợp lệ' });
  await pool.query(
    `INSERT INTO class_sessions
       (class_id, session_date, substitute_user_id, assigned_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE substitute_user_id = VALUES(substitute_user_id), assigned_by = VALUES(assigned_by)`,
    [classId, sessionDate, teacherId, req.user.id]);
  res.json({ ok: true });
}));

router.put('/schedule/:classId/:sessionDate', wrap(async (req, res) => {
  const classId = Number(req.params.classId);
  const { sessionDate } = req.params;
  const status = req.body?.status;
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
  if (!validIsoDate(sessionDate)) return res.status(400).json({ error: 'Ngày học không hợp lệ' });
  if (!['not_taught', 'postponed', 'taught'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái buổi học không hợp lệ' });
  }
  const [[classRow]] = await pool.query(
    `SELECT id, start_time, end_time, room_number FROM classes WHERE id = ?`, [classId]);
  if (!classRow) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const roomNumber = Number(classRow.room_number);
  const dayOfWeek = getIsoWeekday(sessionDate);
  const [[classDay]] = await pool.query(
    'SELECT 1 FROM class_schedule_days WHERE class_id = ? AND day_of_week = ?',
    [classId, dayOfWeek]);
  if (!classDay || !classRow.start_time || !classRow.end_time
    || classRow.room_number === null || roomNumber < 1 || roomNumber > 3) {
    return res.status(400).json({ error: 'Ngày này không khớp với lịch học của lớp' });
  }
  await pool.query(
    `INSERT INTO class_sessions (class_id, session_date, status, updated_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), updated_by = VALUES(updated_by)`,
    [classId, sessionDate, status, req.user.id]);
  res.json({ ok: true });
}));

// Cập nhật nội dung lớp học
router.put('/classes/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const name = text(b.name, 120);
  const description = text(b.description, 20000);
  const fee = Number(b.fee);
  const classSchedule = classScheduleFields(b);
  if (classSchedule.error) return res.status(400).json({ error: classSchedule.error });
  const galleryColumns = b.gallery_columns === undefined ? null : Number(b.gallery_columns);
  let teacher = text(b.teacher_name, 100);
  if (galleryColumns !== null && ![2, 3, 4].includes(galleryColumns)) {
    return res.status(400).json({ error: 'Bố cục ảnh phải có 2, 3 hoặc 4 cột' });
  }
  if (b.teacher_id !== undefined) {
    const teacherId = Number(b.teacher_id);
    if (!Number.isInteger(teacherId) || teacherId < 1) return res.status(400).json({ error: 'Chọn giáo viên hợp lệ' });
    const [[selectedTeacher]] = await pool.query(
      "SELECT full_name FROM users WHERE id = ? AND role = 'user'", [teacherId]);
    if (!selectedTeacher) return res.status(400).json({ error: 'Không tìm thấy giáo viên hợp lệ' });
    teacher = selectedTeacher.full_name;
  }
  if (!name || !teacher || !description) return res.status(400).json({ error: 'Điền đủ các trường' });
  if (!Number.isInteger(fee) || fee < 0) return res.status(400).json({ error: 'Học phí không hợp lệ' });
  const promoted = b.is_promoted ? 1 : 0;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[cls]] = await connection.query('SELECT id FROM classes WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!cls) {
      await connection.rollback();
      return res.status(404).json({ error: 'Không tìm thấy lớp học' });
    }
    if (promoted) await connection.query('UPDATE classes SET is_promoted = 0'); // chỉ một lớp được quảng cáo
    await connection.query(
      `UPDATE classes SET name=?, category_name=?, fee_per_session=?, teacher_name=?, schedule=?, description=?, is_promoted=?,
       gallery_columns=COALESCE(?, gallery_columns), day_of_week=?, start_time=?, end_time=?, room_number=?
       WHERE id=?`,
      [name, name, fee, teacher, classSchedule.schedule, description, promoted, galleryColumns,
        classSchedule.daysOfWeek[0], classSchedule.startTime, classSchedule.endTime, classSchedule.roomNumber, req.params.id]);
    await connection.query('DELETE FROM class_schedule_days WHERE class_id = ?', [req.params.id]);
    await connection.query(
      'INSERT INTO class_schedule_days (class_id, day_of_week) VALUES ?',
      [classSchedule.daysOfWeek.map((day) => [req.params.id, day])]);
    await connection.commit();
    res.json({ ok: true });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

router.post('/classes', wrap(async (req, res) => {
  const b = req.body || {};
  const name = text(b.name, 120);
  const description = text(b.description, 20000);
  const fee = Number(b.fee);
  const classSchedule = classScheduleFields(b);
  const galleryColumns = b.gallery_columns === undefined ? 3 : Number(b.gallery_columns);
  const teacherId = Number(b.teacher_id);
  if (!name || !description) return res.status(400).json({ error: 'Điền đủ các trường' });
  if (classSchedule.error) return res.status(400).json({ error: classSchedule.error });
  if (!Number.isInteger(fee) || fee < 0) return res.status(400).json({ error: 'Học phí không hợp lệ' });
  if (![2, 3, 4].includes(galleryColumns)) return res.status(400).json({ error: 'Bố cục ảnh phải có 2, 3 hoặc 4 cột' });
  if (!Number.isInteger(teacherId) || teacherId < 1) return res.status(400).json({ error: 'Chọn giáo viên hợp lệ' });
  const [[teacher]] = await pool.query("SELECT full_name FROM users WHERE id = ? AND role = 'user'", [teacherId]);
  if (!teacher) return res.status(400).json({ error: 'Không tìm thấy giáo viên hợp lệ' });

  const promoted = b.is_promoted ? 1 : 0;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (promoted) await connection.query('UPDATE classes SET is_promoted = 0');
    const [result] = await connection.query(
      `INSERT INTO classes
         (name, category_name, fee_per_session, teacher_name, schedule, description, is_promoted, gallery_columns,
          day_of_week, start_time, end_time, room_number)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, name, fee, teacher.full_name, classSchedule.schedule, description, promoted, galleryColumns,
        classSchedule.daysOfWeek[0], classSchedule.startTime, classSchedule.endTime, classSchedule.roomNumber]);
    await connection.query(
      'INSERT INTO class_schedule_days (class_id, day_of_week) VALUES ?',
      [classSchedule.daysOfWeek.map((day) => [result.insertId, day])]);
    await connection.query('INSERT INTO class_staff (class_id, user_id) VALUES (?, ?)', [result.insertId, teacherId]);
    await connection.commit();
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

router.post('/classes/:id/images', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Mã lớp không hợp lệ' });
  if (typeof req.body?.image_data !== 'string') return res.status(400).json({ error: 'Chọn ảnh hợp lệ' });
  const match = VALID_CLASS_IMAGE.exec(req.body.image_data);
  if (!match) return res.status(400).json({ error: 'Ảnh phải có định dạng JPEG, PNG hoặc WebP' });
  const imageData = Buffer.from(match[2], 'base64');
  if (!imageData.length || imageData.length > MAX_CLASS_IMAGE_BYTES || imageData.toString('base64') !== match[2]) {
    return res.status(400).json({ error: 'Ảnh phải nhỏ hơn hoặc bằng 2 MB' });
  }
  const [[cls]] = await pool.query('SELECT id FROM classes WHERE id = ?', [classId]);
  if (!cls) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const [result] = await pool.query(
    'INSERT INTO class_page_images (class_id, mime_type, image_data) VALUES (?, ?, ?)',
    [classId, match[1], imageData]);
  res.status(201).json({ id: result.insertId });
}));

router.delete('/classes/:id/images/:imageId', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  if (!Number.isInteger(classId) || classId < 1 || !Number.isInteger(imageId) || imageId < 1) {
    return res.status(400).json({ error: 'Mã ảnh không hợp lệ' });
  }
  const [result] = await pool.query(
    'DELETE FROM class_page_images WHERE id = ? AND class_id = ?', [imageId, classId]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
  res.json({ ok: true });
}));

router.get('/classes', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT c.*, c.fee_per_session AS fee FROM classes c ORDER BY c.id');
  const [classDays] = await pool.query(
    'SELECT class_id, day_of_week FROM class_schedule_days ORDER BY class_id, day_of_week');
  const daysByClass = new Map();
  for (const row of classDays) {
    const days = daysByClass.get(row.class_id) || [];
    days.push(Number(row.day_of_week));
    daysByClass.set(row.class_id, days);
  }
  res.json(rows.map((item) => ({ ...item, days_of_week: daysByClass.get(item.id) || [] })));
}));

router.get('/placement-options', wrap(async (req, res) => {
  const [students] = await pool.query(
    `SELECT s.id, s.full_name,
            IF(s.class_id IS NULL, 0, 1) AS assigned_class_count,
            s.class_id AS assigned_class_id,
            COALESCE(c.name, '') AS assigned_class_names
     FROM students s
     LEFT JOIN classes c ON c.id = s.class_id
     ORDER BY s.full_name`);
  const [staff] = await pool.query("SELECT id, full_name FROM users WHERE role = 'user' ORDER BY full_name");
  res.json({ students, staff });
}));

// Bình luận
router.get('/comments', wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.id, m.author_name, m.email, m.content, m.rating, m.created_at, c.name AS class_name
     FROM comments m JOIN classes c ON c.id = m.class_id ORDER BY m.id DESC`);
  res.json(rows);
}));
router.delete('/comments/:id', wrap(async (req, res) => {
  await pool.query('DELETE FROM comments WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

router.get('/enrollment-requests', wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.id, r.student_name, r.age, r.parent_name, r.parent_phone, r.created_at, c.name AS class_name
     FROM enrollment_requests r JOIN classes c ON c.id = r.class_id
     WHERE r.status = 'pending' ORDER BY r.id DESC`);
  res.json(rows);
}));

router.get('/payroll', wrap(async (req, res) => {
  const range = monthRange(req.query.month);
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  const [rows] = await pool.query(
    `SELECT u.id AS user_id, u.full_name AS teacher_name, c.id AS class_id, c.name AS class_name,
            COALESCE(s.sessions, 0) AS sessions, COALESCE(r.monthly_rate, 0) AS monthly_rate
     FROM class_staff cs
     JOIN users u ON u.id = cs.user_id AND u.role = 'user'
     JOIN classes c ON c.id = cs.class_id
     LEFT JOIN (
       SELECT class_id, COUNT(*) AS sessions
       FROM (
         SELECT DISTINCT class_id, period_date
         FROM attendance
         WHERE period_date >= ? AND period_date < ?
       ) AS class_sessions
       GROUP BY class_id
     ) AS s ON s.class_id = cs.class_id
     LEFT JOIN teacher_monthly_class_rates r
       ON r.class_id = cs.class_id AND r.user_id = cs.user_id AND r.month_start = ?
     ORDER BY u.full_name, c.name`,
    [range.start, range.end, range.start]);
  res.json({ month: req.query.month, rows });
}));

router.get('/tuition', wrap(async (req, res) => {
  const range = monthRange(req.query.month);
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  let classId = null;
  if (req.query.class_id !== undefined && req.query.class_id !== '') {
    classId = Number(req.query.class_id);
    if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
    const [[classRow]] = await pool.query('SELECT id FROM classes WHERE id = ?', [classId]);
    if (!classRow) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  }
  const classFilter = classId === null ? '' : 'WHERE s.class_id = ?';
  const params = [range.start, range.end, range.start];
  if (classId !== null) params.push(classId);
  const [rows] = await pool.query(
    `SELECT s.id AS student_id, s.full_name, c.id AS class_id, c.name AS class_name,
            c.id AS tuition_category_id, c.category_name AS tuition_category, c.fee_per_session,
           COALESCE(a.sessions, 0) AS sessions,
           COALESCE(a.sessions, 0) * c.fee_per_session AS tuition_amount,
           COALESCE(p.status, 'unpaid') AS status
     FROM students s
     JOIN classes c ON c.id = s.class_id
     LEFT JOIN (
       SELECT class_id, student_id, COUNT(*) AS sessions
       FROM attendance
       WHERE status = 'present' AND period_date >= ? AND period_date < ?
       GROUP BY class_id, student_id
     ) AS a ON a.class_id = s.class_id AND a.student_id = s.id
     LEFT JOIN tuition_payments p ON p.student_id = s.id AND p.month_start = ?
     ${classFilter}
     ORDER BY c.name, s.full_name`,
    params);
  const uncategorized = rows.filter((row) => row.tuition_category === null);
  if (uncategorized.length) {
    const classes = [...new Set(uncategorized.map((row) => row.class_name))].join(', ');
    return res.status(409).json({ error: `Chưa có danh mục học phí cho lớp: ${classes}` });
  }
  res.json({ month: req.query.month, rows });
}));

router.put('/tuition/:studentId/payment', wrap(async (req, res) => {
  const range = monthRange(req.body?.month);
  const studentId = Number(req.params.studentId);
  const status = req.body?.status;
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  if (!Number.isInteger(studentId) || studentId < 1) return res.status(400).json({ error: 'Học sinh không hợp lệ' });
  if (!['paid', 'unpaid'].includes(status)) return res.status(400).json({ error: 'Trạng thái thu tiền không hợp lệ' });
  const [[student]] = await pool.query('SELECT id FROM students WHERE id = ?', [studentId]);
  if (!student) return res.status(404).json({ error: 'Không tìm thấy học sinh' });
  await pool.query(
    `INSERT INTO tuition_payments (student_id, month_start, status) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status)`,
    [studentId, range.start, status]);
  res.json({ ok: true });
}));

router.get('/teacher-lessons', wrap(async (req, res) => {
  const range = monthRange(req.query.month);
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  const [rows] = await pool.query(
    `SELECT l.id, l.lesson_date, l.week_number, l.program_name, l.unit_name, l.lesson_title, l.main_content, l.vocabulary,
            c.name AS class_name, u.full_name AS teacher_name
     FROM teacher_lessons l
     JOIN classes c ON c.id = l.class_id
     JOIN users u ON u.id = l.teacher_id
     WHERE l.lesson_date >= ? AND l.lesson_date < ?
     ORDER BY l.lesson_date DESC, l.id DESC LIMIT 500`,
    [range.start, range.end]);
  res.json(rows);
}));

router.put('/payroll/rates', wrap(async (req, res) => {
  const range = monthRange(req.body?.month);
  const rates = req.body?.rates;
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  if (!Array.isArray(rates)) return res.status(400).json({ error: 'Thiếu danh sách mức tiền công' });

  const normalized = [];
  const keys = new Set();
  for (const rate of rates) {
    const classId = Number(rate?.class_id);
    const userId = Number(rate?.user_id);
    const monthlyRate = Number(rate?.monthly_rate);
    const key = `${classId}:${userId}`;
    if (!Number.isInteger(classId) || classId < 1 || !Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ error: 'Thông tin nhân sự hoặc lớp không hợp lệ' });
    }
    if (!Number.isSafeInteger(monthlyRate) || monthlyRate < 0 || monthlyRate > 2147483647) {
      return res.status(400).json({ error: 'Mức tiền công phải là số nguyên không âm' });
    }
    if (keys.has(key)) return res.status(400).json({ error: 'Danh sách có mức tiền công bị trùng' });
    keys.add(key);
    normalized.push({ classId, userId, monthlyRate });
  }

  if (!normalized.length) return res.json({ ok: true });

  const assignments = normalized.map(() => '(cs.class_id = ? AND cs.user_id = ?)').join(' OR ');
  const assignmentParams = normalized.flatMap(({ classId, userId }) => [classId, userId]);
  const [assigned] = await pool.query(
    `SELECT cs.class_id, cs.user_id FROM class_staff cs
     JOIN users u ON u.id = cs.user_id AND u.role = 'user'
     WHERE ${assignments}`, assignmentParams);
  if (assigned.length !== normalized.length) {
    return res.status(400).json({ error: 'Có nhân sự chưa được phân công vào lớp tương ứng' });
  }

  const values = normalized.map(({ classId, userId, monthlyRate }) => [classId, userId, range.start, monthlyRate]);
  await pool.query(
    `INSERT INTO teacher_monthly_class_rates (class_id, user_id, month_start, monthly_rate) VALUES ?
     ON DUPLICATE KEY UPDATE monthly_rate = VALUES(monthly_rate)`,
    [values]);
  res.json({ ok: true });
}));

router.post('/enrollment-requests/:id/approve', wrap(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[request]] = await connection.query(
      "SELECT class_id, student_name, age, parent_name, parent_phone FROM enrollment_requests WHERE id = ? AND status = 'pending' FOR UPDATE",
      [req.params.id]);
    if (!request) {
      await connection.rollback();
      return res.status(404).json({ error: 'Không tìm thấy đăng ký đang chờ duyệt' });
    }
    const [student] = await connection.query(
      'INSERT INTO students (full_name, age, parent_name, parent_phone) VALUES (?,?,?,?)',
      [request.student_name, request.age, request.parent_name, request.parent_phone]);
    await connection.query('UPDATE students SET class_id = ? WHERE id = ?', [request.class_id, student.insertId]);
    await connection.query("UPDATE enrollment_requests SET status = 'approved' WHERE id = ?", [req.params.id]);
    await connection.commit();
    res.json({ ok: true });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

router.post('/enrollment-requests/:id/reject', wrap(async (req, res) => {
  const [result] = await pool.query(
    "UPDATE enrollment_requests SET status = 'rejected' WHERE id = ? AND status = 'pending'", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Không tìm thấy đăng ký đang chờ duyệt' });
  res.json({ ok: true });
}));

router.get('/contacts', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM contacts ORDER BY id DESC');
  res.json(rows);
}));

// Danh sách học sinh của lớp (UC-02)
router.get('/classes/:id/students', wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM students WHERE class_id = ? ORDER BY full_name', [req.params.id]);
  res.json(rows);
}));

router.get('/classes/:id/staff', wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name FROM class_staff cs
     JOIN users u ON u.id = cs.user_id
     WHERE cs.class_id = ? AND u.role = 'user' ORDER BY u.full_name`, [req.params.id]);
  res.json(rows);
}));

router.post('/classes/:id/placement', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  const staffId = Number(req.body?.staff_id);
  const rawStudentIds = req.body?.student_ids;
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
  if (!Number.isInteger(staffId) || staffId < 1) return res.status(400).json({ error: 'Chọn giáo viên hoặc nhân sự' });
  if (!Array.isArray(rawStudentIds) || rawStudentIds.length > 500) {
    return res.status(400).json({ error: 'Danh sách học sinh không hợp lệ (tối đa 500 em mỗi lần)' });
  }
  const studentIds = [...new Set(rawStudentIds.map(Number))];
  if (studentIds.some((id) => !Number.isInteger(id) || id < 1)) {
    return res.status(400).json({ error: 'Danh sách học sinh không hợp lệ' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[cls]] = await connection.query('SELECT id FROM classes WHERE id = ? FOR UPDATE', [classId]);
    if (!cls) {
      await connection.rollback();
      return res.status(404).json({ error: 'Không tìm thấy lớp học' });
    }
    const [[staff]] = await connection.query(
      "SELECT id FROM users WHERE id = ? AND role = 'user'", [staffId]);
    if (!staff) {
      await connection.rollback();
      return res.status(400).json({ error: 'Không tìm thấy giáo viên hoặc nhân sự hợp lệ' });
    }
    let addedStudents = 0;
    if (studentIds.length) {
      const placeholders = studentIds.map(() => '?').join(',');
      const [students] = await connection.query(
        `SELECT id, class_id FROM students WHERE id IN (${placeholders}) FOR UPDATE`, studentIds);
      if (students.length !== studentIds.length) {
        await connection.rollback();
        return res.status(400).json({ error: 'Có học sinh không tồn tại trong danh sách' });
      }
      if (students.some((student) => student.class_id !== null && Number(student.class_id) !== classId)) {
        await connection.rollback();
        return res.status(409).json({ error: 'Một hoặc nhiều học sinh đã được xếp vào lớp khác. Hãy tải lại danh sách học sinh.' });
      }
      addedStudents = students.filter((student) => student.class_id === null).length;
      await connection.query(
        `UPDATE students SET class_id = ? WHERE id IN (${placeholders})`,
        [classId, ...studentIds]);
    }

    const [staffResult] = await connection.query(
      'INSERT IGNORE INTO class_staff (class_id, user_id) VALUES (?,?)', [classId, staffId]);
    await connection.commit();
    res.json({ added_students: addedStudents, staff_assigned: staffResult.affectedRows > 0 });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

router.post('/classes/:id/students', wrap(async (req, res) => {
  const classId = Number(req.params.id);
  const name = text(req.body?.full_name, 100);
  const age = Number(req.body?.age);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
  if (!name) return res.status(400).json({ error: 'Nhập họ tên học sinh' });
  if (!Number.isInteger(age) || age < 1 || age > 100) return res.status(400).json({ error: 'Tuổi học sinh phải từ 1 đến 100' });
  const [[classRow]] = await pool.query('SELECT id FROM classes WHERE id = ?', [classId]);
  if (!classRow) return res.status(404).json({ error: 'Không tìm thấy lớp học' });
  const [r] = await pool.query(
    'INSERT INTO students (full_name, age, parent_name, parent_phone, class_id) VALUES (?,?,?,?,?)',
    [name, age, text(req.body?.parent_name, 100), text(req.body?.parent_phone, 20), classId]);
  res.status(201).json({ id: r.insertId });
}));
router.delete('/classes/:classId/students/:studentId', wrap(async (req, res) => {
  await pool.query('UPDATE students SET class_id = NULL WHERE class_id = ? AND id = ?', [req.params.classId, req.params.studentId]);
  res.json({ ok: true });
}));

// Tổng hợp điểm danh theo tháng (R-05)
router.get('/attendance/summary', wrap(async (req, res) => {
  const range = monthRange(req.query.month);
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  const classId = Number(req.query.class_id);
  const [rows] = await pool.query(
    `SELECT s.id, s.full_name,
            COALESCE(SUM(a.status = 'present'), 0) AS present,
            COALESCE(SUM(a.status = 'absent'), 0)  AS absent,
            COALESCE(SUM(a.status = 'excused'), 0) AS excused
     FROM students s
     LEFT JOIN attendance a ON a.student_id = s.id AND a.class_id = s.class_id
          AND a.period_date >= ? AND a.period_date < ?
     WHERE s.class_id = ? GROUP BY s.id, s.full_name ORDER BY s.full_name`, [range.start, range.end, classId]);
  const [[t]] = await pool.query(
    'SELECT COUNT(DISTINCT period_date) AS total FROM attendance WHERE class_id = ? AND period_date >= ? AND period_date < ?',
    [classId, range.start, range.end]);
  res.json({
    total_periods: t.total,
    students: rows.map((r) => ({ ...r, present: Number(r.present), absent: Number(r.absent), excused: Number(r.excused) })),
  });
}));

// Chi tiết điểm danh của một học sinh trong tháng (R-04)
router.get('/attendance/student/:id', wrap(async (req, res) => {
  const range = monthRange(req.query.month);
  if (!range) return res.status(400).json({ error: 'Tháng không hợp lệ (YYYY-MM)' });
  const [rows] = await pool.query(
    `SELECT a.period_date, a.status, c.name AS class_name FROM attendance a
     JOIN classes c ON c.id = a.class_id
     WHERE a.student_id = ? AND a.period_date >= ? AND a.period_date < ? ORDER BY a.period_date`,
    [req.params.id, range.start, range.end]);
  res.json(rows);
}));

export default router;
