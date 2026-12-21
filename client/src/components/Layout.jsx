import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // Đếm lượt xem các trang công khai; đóng menu khi chuyển trang
  useEffect(() => {
    setOpen(false);
    if (!pathname.startsWith('/quan-tri') && !pathname.startsWith('/diem-danh')
      && !pathname.startsWith('/ho-so') && !pathname.startsWith('/lich-day')
      && !pathname.startsWith('/chuong-trinh-day'))
      api('/stats/view', { method: 'POST' }).catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-row">
          <NavLink to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">Thu</span>
            <span>Anh ngữ cô Thu</span>
          </NavLink>
          <button className="menu-btn" aria-expanded={open} aria-label="Mở menu" onClick={() => setOpen(!open)}>
            {open ? 'Đóng' : 'Menu'}
          </button>
          <nav className={`nav ${open ? 'open' : ''}`}>
            <NavLink to="/" end>Trang chủ</NavLink>
            <NavLink to="/gioi-thieu">Giới thiệu</NavLink>
            {user?.role === 'admin' && <NavLink to="/diem-danh">Điểm danh</NavLink>}
            {user?.role === 'user' && <NavLink to="/ho-so">Hồ sơ cá nhân</NavLink>}
            {user?.role === 'user' && <NavLink to="/lich-day">Lịch dạy</NavLink>}
            {user?.role === 'user' && <NavLink to="/chuong-trinh-day">Chương trình dạy</NavLink>}
            {user?.role === 'admin' && <NavLink to="/quan-tri">Quản trị</NavLink>}
            {user
              ? <button className="link-btn" onClick={handleLogout}>Đăng xuất ({user.username})</button>
              : <NavLink className="nav-cta" to="/dang-nhap">Đăng nhập</NavLink>}
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <p className="footer-brand">Anh ngữ cô Thu</p>
            <p>Lớp tiếng Anh cuối tuần cho học sinh tiểu học và THCS.</p>
          </div>
          <div>
            <p className="footer-label">Địa điểm</p>
            <p>Ứng Hòa, Hà Nội<br />Thứ 7 và Chủ nhật, 8:00 – 17:30</p>
          </div>
          <div>
            <p className="footer-label">Trang</p>
            <p><NavLink to="/gioi-thieu">Giới thiệu và liên hệ</NavLink></p>
          </div>
        </div>
      </footer>
    </>
  );
}
