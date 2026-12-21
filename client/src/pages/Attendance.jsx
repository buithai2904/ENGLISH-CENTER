import { useEffect, useState } from 'react';
import { api, todayLocal } from '../api.js';

export const STATUS = {
  present: { mark: '1', label: 'Có mặt' },
  absent: { mark: '0', label: 'Vắng' },
  excused: { mark: 'P', label: 'Có phép' },
};

export default function Attendance({ session, onClose }) {
  const embedded = Boolean(session);
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(session ? String(session.class_id) : '');
  const [date, setDate] = useState(session?.session_date || todayLocal());
  const [students, setStudents] = useState([]);
  const [recorded, setRecorded] = useState(false);
  const [state, setState] = useState({ msg: '', error: false });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (embedded) return undefined;
    let active = true;
    api('/attendance/classes').then((rows) => {
      if (!active) return;
      setClasses(rows);
      setClassId((current) => current || (rows[0] ? String(rows[0].id) : ''));
    }).catch((e) => {
      if (active) setState({ msg: e.message, error: true });
    });
    return () => { active = false; };
  }, [embedded]);

  useEffect(() => {
    if (!embedded) return;
    setClassId(String(session.class_id));
    setDate(session.session_date);
  }, [embedded, session?.class_id, session?.session_date]);

  useEffect(() => {
    if (!classId || !date) return;
    let active = true;
    setLoading(true);
    setState({ msg: '', error: false });
    setStudents([]);
    setRecorded(false);
    setDirty(false);
    api(`/attendance/classes/${classId}?date=${date}`)
      .then((d) => {
        if (!active) return;
        setStudents(d.students);
        setRecorded(d.recorded);
      })
      .catch((e) => {
        if (active) setState({ msg: e.message, error: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [classId, date]);

  const mark = (id, status) => {
    setStudents((current) => current.map((s) => (s.id === id ? { ...s, status } : s)));
    setDirty(true);
  };
  const unmarked = students.filter((s) => !s.status).length;

  async function save() {
    setSaving(true);
    const wasRecorded = recorded;
    try {
      await api(`/attendance/classes/${classId}`, {
        method: 'PUT',
        body: { date, entries: students.map((s) => ({ student_id: s.id, status: s.status })) },
      });
      setRecorded(true);
      setDirty(false);
      setState({ msg: wasRecorded ? 'Đã cập nhật điểm danh.' : 'Đã lưu điểm danh.', error: false });
    } catch (e) {
      setState({ msg: e.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={embedded ? 'attendance-embedded' : 'container section'}>
      {embedded ? (
        <div className="attendance-session-heading">
          <div>
            <h2>Điểm danh lớp {session.class_name}</h2>
            <p className="muted">Ngày học: {session.session_date}</p>
          </div>
          <button
            className="btn secondary"
            type="button"
            disabled={saving}
            onClick={() => {
              if (!dirty || window.confirm('Bạn có thay đổi chưa lưu. Đóng phần điểm danh?')) onClose?.();
            }}
          >
            Đóng
          </button>
        </div>
      ) : <h1>Điểm danh</h1>}
      {!embedded && classes.length === 0 && !state.error && !loading && (
        <p className="muted">Bạn chưa được phân công lớp nào. Liên hệ quản lý trung tâm.</p>
      )}
      {!embedded && (
        <div className="toolbar">
          <label>Lớp
            <select value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Ngày học
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
      )}

      {recorded && <p className="notice ok">Buổi này đã có điểm danh. Bạn có thể sửa và lưu lại.</p>}
      {loading && <p className="muted">Đang tải danh sách học sinh...</p>}

      {!loading && students.length > 0 && (
        <>
          <button className="btn secondary" type="button"
            onClick={() => {
              setStudents((current) => current.map((s) => ({ ...s, status: s.status || 'present' })));
              setDirty(true);
            }}>
            Đánh dấu số còn lại là có mặt
          </button>
          <ul className="roll">
            {students.map((s) => (
              <li key={s.id}>
                <span className="roll-name">{s.full_name}</span>
                <span className="seg" role="group" aria-label={`Điểm danh ${s.full_name}`}>
                  {Object.entries(STATUS).map(([key, v]) => (
                    <button key={key} type="button" aria-pressed={s.status === key}
                      className={`seg-btn ${key} ${s.status === key ? 'on' : ''}`} onClick={() => mark(s.id, key)}>
                      <b>{v.mark}</b> {v.label}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <div className="save-bar">
            <span className="muted">{unmarked > 0 ? `Còn ${unmarked} học sinh chưa đánh dấu` : 'Đã đánh dấu đủ cả lớp'}</span>
            <button className="btn" onClick={save} disabled={unmarked > 0 || saving || !dirty}>
              {saving ? 'Đang lưu...' : recorded ? 'Lưu thay đổi' : 'Lưu điểm danh'}
            </button>
          </div>
        </>
      )}
      {!loading && classId && students.length === 0 && !state.error && <p className="muted">Lớp này chưa có học sinh.</p>}
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}
    </div>
  );
}
