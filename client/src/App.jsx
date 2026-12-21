import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { RequireRole, useAuth } from './auth.jsx';
import Home from './pages/Home.jsx';
import ClassDetail from './pages/ClassDetail.jsx';
import About from './pages/About.jsx';
import Login from './pages/Login.jsx';
import Attendance from './pages/Attendance.jsx';
import Admin from './pages/Admin.jsx';
import TeacherProfile from './pages/TeacherProfile.jsx';
import TeacherLessons from './pages/TeacherLessons.jsx';
import TeacherSchedule from './pages/TeacherSchedule.jsx';

function AttendanceRoute() {
  const { user } = useAuth();
  return user?.role === 'user' ? <Navigate to="/lich-day" replace /> : <Attendance />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="lop/:id" element={<ClassDetail />} />
        <Route path="gioi-thieu" element={<About />} />
        <Route path="dang-nhap" element={<Login />} />
        <Route path="diem-danh" element={<RequireRole><AttendanceRoute /></RequireRole>} />
        <Route path="ho-so" element={<RequireRole role="user"><TeacherProfile /></RequireRole>} />
        <Route path="lich-day" element={<RequireRole role="user"><TeacherSchedule /></RequireRole>} />
        <Route path="chuong-trinh-day" element={<RequireRole role="user"><TeacherLessons /></RequireRole>} />
        <Route path="quan-tri" element={<RequireRole role="admin"><Admin /></RequireRole>} />
        <Route path="*" element={<div className="container section"><h1>Không tìm thấy trang</h1><p>Đường dẫn này không có trên trang. <Link to="/">Về trang chủ</Link></p></div>} />
      </Route>
    </Routes>
  );
}
