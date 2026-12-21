import { useEffect, useState } from 'react';
import { api } from '../api.js';
import AdminClasses from './admin/AdminClasses.jsx';
import AdminModeration from './admin/AdminModeration.jsx';
import AdminAttendance from './admin/AdminAttendance.jsx';
import AdminPayroll from './admin/AdminPayroll.jsx';
import AdminPlacement from './admin/AdminPlacement.jsx';
import AdminTeacherLessons from './admin/AdminTeacherLessons.jsx';
import AdminSchedule from './admin/AdminSchedule.jsx';

const TABS = [
  ['overview', 'Tổng quan'],
  ['classes', 'Lớp học'],
  ['schedule', 'Lịch dạy'],
  ['placement', 'Xếp lớp nhanh'],
  ['moderation', 'Đăng ký và liên hệ'],
  ['attendance', 'Điểm danh và Học phí'],
  ['payroll', 'Tiền công giáo viên'],
  ['teacher-lessons', 'Chương trình dạy'],
];

function Overview() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS).catch(() => {}); }, []);
  if (!s) return <p>Đang tải...</p>;
  return (
    <dl className="stat-row">
      <div><dd>{s.total_views.toLocaleString('vi-VN')}</dd><dt>Lượt xem toàn website</dt></div>
      <div><dd>{s.pending_enrollment_requests}</dd><dt>Đăng ký chờ duyệt</dt></div>
      <div><dd>{s.contacts}</dd><dt>Ý kiến liên hệ</dt></div>
    </dl>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="container section">
      <h1>Quản trị</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'classes' && <AdminClasses />}
      {tab === 'schedule' && <AdminSchedule />}
      {tab === 'placement' && <AdminPlacement />}
      {tab === 'moderation' && <AdminModeration />}
      {tab === 'attendance' && <AdminAttendance />}
      {tab === 'payroll' && <AdminPayroll />}
      {tab === 'teacher-lessons' && <AdminTeacherLessons />}
    </div>
  );
}
