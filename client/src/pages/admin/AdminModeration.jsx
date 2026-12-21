import { useEffect, useState } from 'react';
import { api, formatDate } from '../../api.js';
import Stars from '../../components/Stars.jsx';

export default function AdminModeration() {
  const [requests, setRequests] = useState([]);
  const [comments, setComments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState('');

  const load = () => {
    api('/admin/enrollment-requests').then(setRequests).catch((e) => setError(e.message));
    api('/admin/comments').then(setComments);
    api('/admin/contacts').then(setContacts);
  };
  useEffect(load, []);

  async function processRequest(id, action) {
    try {
      await api(`/admin/enrollment-requests/${id}/${action}`, { method: 'POST' });
      setRequests((current) => current.filter((request) => request.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Xóa bình luận này?')) return;
    await api(`/admin/comments/${id}`, { method: 'DELETE' });
    setComments(comments.filter((c) => c.id !== id));
  }

  return (
    <div>
      <h2>Đăng ký chờ duyệt ({requests.length})</h2>
      {error && <p className="notice error" role="status">{error}</p>}
      {requests.length === 0 && <p className="muted">Chưa có đăng ký chờ duyệt.</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Lớp</th><th>Học sinh</th><th>Tuổi</th><th>Phụ huynh</th><th>Điện thoại</th><th>Ngày đăng ký</th><th></th></tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.class_name}</td>
                <td>{request.student_name}</td>
                <td>{request.age ?? '—'}</td>
                <td>{request.parent_name}</td>
                <td>{request.parent_phone}</td>
                <td>{formatDate(request.created_at)}</td>
                <td>
                  <button className="link-btn" onClick={() => processRequest(request.id, 'approve')}>Duyệt</button>
                  {' · '}
                  <button className="link-btn danger" onClick={() => processRequest(request.id, 'reject')}>Từ chối</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Bình luận cũ ({comments.length})</h2>
      {comments.length === 0 && <p className="muted">Chưa có bình luận.</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Lớp</th><th>Người gửi</th><th>Đánh giá</th><th>Nội dung</th><th>Ngày</th><th></th></tr></thead>
          <tbody>
            {comments.map((c) => (
              <tr key={c.id}>
                <td>{c.class_name}</td>
                <td>{c.author_name}<br /><small className="muted">{c.email}</small></td>
                <td><Stars value={c.rating} /></td>
                <td>{c.content}</td>
                <td>{formatDate(c.created_at)}</td>
                <td><button className="link-btn danger" onClick={() => remove(c.id)}>Xóa</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Ý kiến liên hệ ({contacts.length})</h2>
      {contacts.length === 0 && <p className="muted">Chưa có ý kiến liên hệ.</p>}
      <ul className="comment-list">
        {contacts.map((m) => (
          <li key={m.id}>
            <div className="comment-head"><strong>{m.name}</strong> <small className="muted">{m.email} · {formatDate(m.created_at)}</small></div>
            <p>{m.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
