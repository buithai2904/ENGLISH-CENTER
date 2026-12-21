import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { STATUS } from '../Attendance.jsx';
import AdminTuition from './AdminTuition.jsx';

const thisMonth = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7);

export default function AdminAttendance() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('attendance');

  useEffect(() => {
    api('/admin/classes').then((rows) => { setClasses(rows); if (rows[0]) setClassId(String(rows[0].id)); });
  }, []);

  useEffect(() => {
    if (!classId || !month) return;
    setDetail(null); setError('');
    api(`/admin/attendance/summary?class_id=${classId}&month=${month}`).then(setData).catch((e) => setError(e.message));
  }, [classId, month]);

  async function showDetail(s) {
    const rows = await api(`/admin/attendance/student/${s.id}?month=${month}`);
    setDetail({ name: s.full_name, rows });
  }

  if (view === 'tuition') {
    return <AdminTuition
      month={month}
      onMonthChange={setMonth}
      onBack={() => setView('attendance')}
      initialClassId={classId}
    />;
  }

  return (
    <div>
      <div className="toolbar">
        <label>Lớp
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Tháng<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
      </div>
      {error && <p className="notice error">{error}</p>}
      {data && (
        <>
          <div className="placement-heading">
            <p>Tổng số buổi đã điểm danh trong tháng: <strong>{data.total_periods}</strong></p>
            <button className="btn" type="button" onClick={() => setView('tuition')}>Tính học phí</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Học sinh</th><th>Có mặt</th><th>Vắng</th><th>Có phép</th><th>Tổng số buổi</th><th></th></tr></thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id}>
                    <td>{s.full_name}</td><td>{s.present}</td><td>{s.absent}</td><td>{s.excused}</td>
                    <td>{data.total_periods}</td>
                    <td><button className="link-btn" onClick={() => showDetail(s)}>Xem từng buổi</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {detail && (
        <section className="detail-box">
          <h3>{detail.name} · tháng {month}</h3>
          {detail.rows.length === 0 ? <p className="muted">Chưa có buổi nào.</p> : (
            <ul className="mini-list">
              {detail.rows.map((r, i) => (
                <li key={i}>{r.period_date} · {r.class_name} · <span className={`chip ${r.status}`}>{STATUS[r.status].mark} {STATUS[r.status].label}</span></li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
