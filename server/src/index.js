import express from 'express';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import attendanceRoutes from './routes/attendance.js';
import adminRoutes from './routes/admin.js';
import teacherRoutes from './routes/teacher.js';

const app = express();
app.use(express.json({ limit: '3mb' }));

// CORS thủ công để app mobile / web khác origin có thể gọi API
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api', publicRoutes);

app.use((req, res) => res.status(404).json({ error: 'Không tìm thấy' }));
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Ảnh tải lên quá lớn (tối đa 2 MB)' });
  res.status(500).json({ error: 'Lỗi máy chủ' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API chạy tại http://localhost:${port}`));
