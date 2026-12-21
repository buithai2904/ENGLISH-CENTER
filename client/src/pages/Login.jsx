import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      const user = await login(form.username, form.password);
      navigate(user.role === 'admin' ? '/quan-tri' : '/lich-day');
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="container section">
      <div className="auth-card">
      <p className="eyebrow on-paper">Giáo viên và quản trị</p>
      <h1>Đăng nhập</h1>
      <p className="muted">Dùng tài khoản được trung tâm cấp để xem lịch dạy, điểm danh hoặc quản trị.</p>
      <form className="form" onSubmit={submit}>
        <label>Tên đăng nhập
          <input value={form.username} autoComplete="username" onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        </label>
        <label>Mật khẩu
          <input type="password" value={form.password} autoComplete="current-password" onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </label>
        <button className="btn" type="submit">Đăng nhập</button>
        {error && <p className="notice error" role="alert">{error}</p>}
      </form>
      </div>
    </div>
  );
}
