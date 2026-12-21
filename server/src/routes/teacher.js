import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../auth.js';
import { wrap, text } from '../utils.js';

const router = Router();
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const VALID_PHOTO = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

router.use(requireAuth, (req, res, next) => {
  if (req.user.role !== 'user') return res.status(403).json({ error: 'Chỉ tài khoản giáo viên mới được phép' });
  next();
});

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isoWeekday(value) {
  const weekday = new Date(`${value}T00:00:00.000Z`).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

function shiftDate(value, days) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function lessonFields(body) {
  const classId = Number(body?.class_id);
  const lessonDate = body?.lesson_date;
  const weekNumber = Number(body?.week_number);
  const programName = text(body?.program_name, 150);
  const unitName = text(body?.unit_name, 150);
  const lessonTitle = text(body?.lesson_title, 200);
  const mainContent = text(body?.main_content, 5000);
  const vocabulary = text(body?.vocabulary, 5000);
  if (!Number.isInteger(classId) || classId < 1) return { error: 'Chọn lớp học' };
  if (!validDate(lessonDate)) return { error: 'Ngày dạy không hợp lệ' };
  if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 99) return { error: 'Tuần phải từ 1 đến 99' };
  if (!programName || !lessonTitle || !mainContent) return { error: 'Nhập chương trình dạy, bài học và nội dung chính' };
  return { classId, lessonDate, weekNumber, programName, unitName, lessonTitle, mainContent, vocabulary };
}

async function canTeach(userId, classId) {
  const [rows] = await pool.query(
    'SELECT 1 FROM class_staff WHERE user_id = ? AND class_id = ?', [userId, classId]);
  return rows.length > 0;
}

router.get('/schedule', wrap(async (req, res) => {
  const requestedWeek = req.query.week;
  if (!validDate(requestedWeek)) return res.status(400).json({ error: 'Ngày tuần không hợp lệ' });
  const weekStart = shiftDate(requestedWeek, 1 - isoWeekday(requestedWeek));
  const weekEnd = shiftDate(weekStart, 6);
  const [classes] = await pool.query(
    `SELECT c.id AS class_id, c.name AS class_name, c.teacher_name,
            TIME_FORMAT(c.start_time, '%H:%i') AS start_time,
            TIME_FORMAT(c.end_time, '%H:%i') AS end_time,
            c.room_number, d.day_of_week
     FROM class_staff cs
     JOIN classes c ON c.id = cs.class_id
     LEFT JOIN class_schedule_days d ON d.class_id = c.id
     WHERE cs.user_id = ?
     ORDER BY d.day_of_week, c.start_time, c.name`,
    [req.user.id]);
  const [classSessions] = await pool.query(
    `SELECT class_id, session_date, status, substitute_user_id
     FROM class_sessions
     WHERE session_date >= ? AND session_date < DATE_ADD(?, INTERVAL 7 DAY)`,
    [weekStart, weekStart]);
  const substitutionBySession = new Map(
    classSessions
      .filter((item) => item.substitute_user_id !== null)
      .map((item) => [`${item.class_id}:${item.session_date}`, item]),
  );
  const [delegatedSessions] = await pool.query(
    `SELECT c.id AS class_id, c.name AS class_name, c.teacher_name,
            TIME_FORMAT(c.start_time, '%H:%i') AS start_time,
            TIME_FORMAT(c.end_time, '%H:%i') AS end_time,
            c.room_number, d.day_of_week, s.session_date
     FROM class_sessions s
     JOIN classes c ON c.id = s.class_id
     JOIN class_schedule_days d ON d.class_id = c.id
     WHERE s.substitute_user_id = ?
       AND s.session_date >= ? AND s.session_date < DATE_ADD(?, INTERVAL 7 DAY)`,
    [req.user.id, weekStart, weekStart]);
  const statusBySession = new Map(
    classSessions.map((item) => [`${item.class_id}:${item.session_date}`, item.status]),
  );
  const validSchedules = classes.filter((item) => (
    item.day_of_week !== null
      && Number(item.day_of_week) >= 1 && Number(item.day_of_week) <= 7
      && item.start_time && item.end_time
      && item.room_number !== null && Number(item.room_number) >= 1 && Number(item.room_number) <= 3
  ));
  const scheduledClassIds = new Set(validSchedules.map((item) => item.class_id));
  const unscheduledClasses = new Set(classes
    .filter((item) => !scheduledClassIds.has(item.class_id))
    .map((item) => item.class_id));
  const regularSessions = validSchedules.flatMap((item) => {
    const sessionDate = shiftDate(weekStart, Number(item.day_of_week) - 1);
    if (substitutionBySession.has(`${item.class_id}:${sessionDate}`)) return [];
    return [{
      ...item,
      day_of_week: Number(item.day_of_week),
      session_date: sessionDate,
      room_number: Number(item.room_number),
      is_substitute: false,
      status: statusBySession.get(`${item.class_id}:${sessionDate}`) || 'not_taught',
    }];
  });
  const substituteSchedule = delegatedSessions
    .filter((item) => Number(item.day_of_week) === isoWeekday(item.session_date)
      && item.start_time && item.end_time
      && item.room_number !== null && Number(item.room_number) >= 1 && Number(item.room_number) <= 3)
    .map((item) => ({
      ...item,
      day_of_week: Number(item.day_of_week),
      room_number: Number(item.room_number),
      is_substitute: true,
      status: statusBySession.get(`${item.class_id}:${item.session_date}`) || 'not_taught',
    }));
  const sessions = [...regularSessions, ...substituteSchedule]
    .sort((a, b) => a.day_of_week - b.day_of_week
      || a.start_time.localeCompare(b.start_time)
      || a.class_name.localeCompare(b.class_name, 'vi'));

  res.json({ week_start: weekStart, week_end: weekEnd, unscheduled_classes: unscheduledClasses.size, sessions });
}));

router.put('/schedule/:classId/:sessionDate', wrap(async (req, res) => {
  const classId = Number(req.params.classId);
  const { sessionDate } = req.params;
  const status = req.body?.status;
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Lớp học không hợp lệ' });
  if (!validDate(sessionDate)) return res.status(400).json({ error: 'Ngày học không hợp lệ' });
  if (!['taught', 'postponed'].includes(status)) {
    return res.status(400).json({ error: 'Chọn trạng thái Đã dạy hoặc Hoãn' });
  }
  const dayOfWeek = isoWeekday(sessionDate);
  const [[classDay]] = await pool.query(
    `SELECT c.id FROM classes c
     JOIN class_schedule_days d ON d.class_id = c.id AND d.day_of_week = ?
     WHERE c.id = ? AND c.start_time IS NOT NULL AND c.end_time IS NOT NULL
       AND c.room_number BETWEEN 1 AND 3`,
    [dayOfWeek, classId]);
  if (!classDay) return res.status(404).json({ error: 'Không tìm thấy buổi học trong lịch của lớp' });

  const [[substitution]] = await pool.query(
    'SELECT substitute_user_id FROM class_sessions WHERE class_id = ? AND session_date = ?',
    [classId, sessionDate]);
  const hasSubstitute = substitution?.substitute_user_id !== null
    && substitution?.substitute_user_id !== undefined;
  const isAssignedSubstitute = hasSubstitute
    && Number(substitution.substitute_user_id) === Number(req.user.id);
  if (!isAssignedSubstitute && !(await canTeach(req.user.id, classId))) {
    return res.status(403).json({ error: 'Bạn không được phân công dạy buổi học này' });
  }
  if (hasSubstitute && !isAssignedSubstitute) {
    return res.status(403).json({ error: 'Buổi học này đã được phân công cho giáo viên dạy thay' });
  }
  await pool.query(
    `INSERT INTO class_sessions (class_id, session_date, status, updated_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), updated_by = VALUES(updated_by)`,
    [classId, sessionDate, status, req.user.id]);
  res.json({ ok: true });
}));

router.get('/profile', wrap(async (req, res) => {
  const [[profile]] = await pool.query(
    `SELECT full_name, age, qualification, phone, photo_mime_type, photo_data
     FROM users WHERE id = ?`, [req.user.id]);
  res.json({
    full_name: profile.full_name,
    age: profile.age,
    qualification: profile.qualification || '',
    phone: profile.phone || '',
    photo_data: profile.photo_data
      ? `data:${profile.photo_mime_type};base64,${Buffer.from(profile.photo_data).toString('base64')}`
      : '',
  });
}));

router.put('/profile', wrap(async (req, res) => {
  const fullName = text(req.body?.full_name, 100);
  const age = Number(req.body?.age);
  const qualification = text(req.body?.qualification, 255);
  const phone = text(req.body?.phone, 30);
  const phoneDigits = phone.replace(/\D/g, '');
  if (!fullName || !qualification || !phone) return res.status(400).json({ error: 'Điền tên, trình độ và số điện thoại' });
  if (!Number.isInteger(age) || age < 18 || age > 100) return res.status(400).json({ error: 'Tuổi phải từ 18 đến 100' });
  if (!/^\+?[0-9][0-9\s()-]*$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return res.status(400).json({ error: 'Số điện thoại không hợp lệ' });
  }

  const clearPhoto = req.body?.clear_photo === true;
  let photo = null;
  if (!clearPhoto && req.body?.photo_data !== undefined && req.body.photo_data !== '') {
    if (typeof req.body.photo_data !== 'string') return res.status(400).json({ error: 'Ảnh không hợp lệ' });
    const match = VALID_PHOTO.exec(req.body.photo_data);
    if (!match) return res.status(400).json({ error: 'Ảnh phải có định dạng JPEG, PNG hoặc WebP' });
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > MAX_PHOTO_BYTES || bytes.toString('base64') !== match[2]) {
      return res.status(400).json({ error: 'Ảnh phải nhỏ hơn hoặc bằng 2 MB' });
    }
    photo = { mimeType: match[1], bytes };
  }

  if (clearPhoto) {
    await pool.query(
      'UPDATE users SET full_name=?, age=?, qualification=?, phone=?, photo_mime_type=NULL, photo_data=NULL WHERE id=?',
      [fullName, age, qualification, phone, req.user.id]);
  } else if (photo) {
    await pool.query(
      'UPDATE users SET full_name=?, age=?, qualification=?, phone=?, photo_mime_type=?, photo_data=? WHERE id=?',
      [fullName, age, qualification, phone, photo.mimeType, photo.bytes, req.user.id]);
  } else {
    await pool.query(
      'UPDATE users SET full_name=?, age=?, qualification=?, phone=? WHERE id=?',
      [fullName, age, qualification, phone, req.user.id]);
  }
  res.json({ ok: true });
}));

router.get('/lessons', wrap(async (req, res) => {
  const classId = Number(req.query.class_id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'Chọn lớp học' });
  if (!(await canTeach(req.user.id, classId))) return res.status(403).json({ error: 'Bạn không được phân công lớp này' });
  const [rows] = await pool.query(
    `SELECT id, class_id, lesson_date, week_number, program_name, unit_name, lesson_title, main_content, vocabulary
     FROM teacher_lessons
     WHERE teacher_id = ? AND class_id = ?
     ORDER BY week_number, lesson_date, id LIMIT 100`, [req.user.id, classId]);
  res.json(rows);
}));

router.post('/lessons', wrap(async (req, res) => {
  const fields = lessonFields(req.body);
  if (fields.error) return res.status(400).json({ error: fields.error });
  if (!(await canTeach(req.user.id, fields.classId))) return res.status(403).json({ error: 'Bạn không được phân công lớp này' });
  const [result] = await pool.query(
    `INSERT INTO teacher_lessons
       (teacher_id, class_id, lesson_date, week_number, program_name, unit_name, lesson_title, main_content, vocabulary)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [req.user.id, fields.classId, fields.lessonDate, fields.weekNumber, fields.programName, fields.unitName, fields.lessonTitle, fields.mainContent, fields.vocabulary]);
  res.status(201).json({ id: result.insertId });
}));

router.put('/lessons/:id', wrap(async (req, res) => {
  const fields = lessonFields(req.body);
  if (fields.error) return res.status(400).json({ error: fields.error });
  if (!(await canTeach(req.user.id, fields.classId))) return res.status(403).json({ error: 'Bạn không được phân công lớp này' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[lesson]] = await connection.query(
      `SELECT l.id FROM teacher_lessons l
       JOIN class_staff cs ON cs.class_id = l.class_id AND cs.user_id = l.teacher_id
       WHERE l.id = ? AND l.teacher_id = ? FOR UPDATE`,
      [req.params.id, req.user.id]);
    if (!lesson) {
      await connection.rollback();
      return res.status(404).json({ error: 'Không tìm thấy chương trình dạy trong lớp được phân công' });
    }
    await connection.query(
      `UPDATE teacher_lessons
       SET class_id=?, lesson_date=?, week_number=?, program_name=?, unit_name=?, lesson_title=?, main_content=?, vocabulary=?
       WHERE id=? AND teacher_id=?`,
      [fields.classId, fields.lessonDate, fields.weekNumber, fields.programName, fields.unitName, fields.lessonTitle, fields.mainContent, fields.vocabulary, req.params.id, req.user.id]);
    await connection.commit();
    res.json({ ok: true });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

router.delete('/lessons/:id', wrap(async (req, res) => {
  const [result] = await pool.query(
    `DELETE l FROM teacher_lessons l
     JOIN class_staff cs ON cs.class_id = l.class_id AND cs.user_id = l.teacher_id
     WHERE l.id = ? AND l.teacher_id = ?`, [req.params.id, req.user.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Không tìm thấy chương trình dạy' });
  res.json({ ok: true });
}));

export default router;
