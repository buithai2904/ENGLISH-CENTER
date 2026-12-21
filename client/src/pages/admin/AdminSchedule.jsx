import { useEffect, useState } from 'react';
import { api, todayLocal } from '../../api.js';
import {
  endOfWeek,
  formatScheduleDate,
  mondayOf,
  SCHEDULE_STATUS_OPTIONS,
  shiftWeek,
  WEEKDAY_LABELS,
} from '../../schedule.js';

export default function AdminSchedule() {
  const [week, setWeek] = useState(() => mondayOf(todayLocal()));
  const [sessions, setSessions] = useState([]);
  const [draftStatuses, setDraftStatuses] = useState({});
  const [draftSubstitutions, setDraftSubstitutions] = useState({});
  const [staff, setStaff] = useState([]);
  const [unscheduledClasses, setUnscheduledClasses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingSession, setSavingSession] = useState('');
  const [savingSubstitution, setSavingSubstitution] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    api('/admin/placement-options')
      .then((data) => { if (active) setStaff(data.staff); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setMessage('');
    setDraftStatuses({});
    setDraftSubstitutions({});
    api(`/admin/schedule?week=${week}`)
      .then((data) => {
        if (!active) return;
        setSessions(data.sessions);
        setUnscheduledClasses(data.unscheduled_classes);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [week]);

  function changeWeek(value) {
    if (value) setWeek(mondayOf(value));
  }

  async function saveStatus(session) {
    const key = `${session.class_id}:${session.session_date}`;
    const status = draftStatuses[key];
    if (!status || status === session.status) return;
    setSavingSession(key);
    setError('');
    setMessage('');
    try {
      await api(`/admin/schedule/${session.class_id}/${session.session_date}`, {
        method: 'PUT',
        body: { status },
      });
      setSessions((current) => current.map((item) => (
        item.class_id === session.class_id && item.session_date === session.session_date
          ? { ...item, status }
          : item
      )));
      setDraftStatuses((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setMessage(`Đã cập nhật trạng thái lớp ${session.class_name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSession('');
    }
  }

  async function saveSubstitution(session) {
    const key = `${session.class_id}:${session.session_date}`;
    const selectedId = draftSubstitutions[key] ?? '';
    const currentId = session.substitute_teacher_id ? String(session.substitute_teacher_id) : '';
    if (selectedId === currentId) return;
    setSavingSubstitution(key);
    setError('');
    setMessage('');
    try {
      await api(`/admin/schedule/${session.class_id}/${session.session_date}/substitution`, {
        method: 'PUT',
        body: { teacher_id: selectedId ? Number(selectedId) : null },
      });
      const substitute = staff.find((member) => String(member.id) === selectedId);
      setSessions((current) => current.map((item) => (
        item.class_id === session.class_id && item.session_date === session.session_date
          ? {
            ...item,
            substitute_teacher_id: substitute?.id || null,
            substitute_teacher_name: substitute?.full_name || '',
          }
          : item
      )));
      setDraftSubstitutions((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setMessage(selectedId
        ? `Đã phân công ${substitute?.full_name} dạy thay lớp ${session.class_name}.`
        : `Đã gỡ phân công dạy thay lớp ${session.class_name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSubstitution('');
    }
  }

  return (
    <section aria-labelledby="admin-schedule-title">
      <div className="weekly-schedule-heading">
        <div>
          <h2 id="admin-schedule-title">Lịch dạy toàn trung tâm</h2>
          <p className="muted">Lịch lặp theo thứ của từng lớp. Trạng thái được lưu riêng cho từng ngày học.</p>
        </div>
        <div className="weekly-schedule-controls">
          <button className="btn secondary" type="button" onClick={() => setWeek((current) => shiftWeek(current, -1))}>
            ← Tuần trước
          </button>
          <label>
            <span className="visually-hidden">Chọn tuần theo ngày</span>
            <input type="date" value={week} onChange={(event) => changeWeek(event.target.value)} />
          </label>
          <button className="btn secondary" type="button" onClick={() => setWeek((current) => shiftWeek(current, 1))}>
            Tuần sau →
          </button>
          <button className="link-btn" type="button" onClick={() => setWeek(mondayOf(todayLocal()))}>
            Tuần này
          </button>
        </div>
      </div>

      <p className="weekly-schedule-range">
        Tuần từ <strong>{formatScheduleDate(week)}</strong> đến <strong>{formatScheduleDate(endOfWeek(week))}</strong>
      </p>
      {unscheduledClasses > 0 && (
        <p className="notice error" role="status">
          Có {unscheduledClasses} lớp chưa khai báo đủ thứ, giờ học hoặc phòng; hãy bổ sung tại tab Lớp học.
        </p>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      {message && <p className="notice ok" role="status">{message}</p>}
      {loading && <p>Đang tải lịch dạy...</p>}
      {!loading && !error && sessions.length === 0 && (
        <p className="muted">Không có buổi học nào được xếp trong tuần này.</p>
      )}
      {!loading && sessions.length > 0 && (
        <div className="table-wrap">
          <table className="weekly-schedule-table">
            <thead>
              <tr>
                <th>Lớp học</th>
                <th>Giờ</th>
                <th>Thứ</th>
                <th>Ngày</th>
                <th>Phòng</th>
                <th>Giáo viên</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const key = `${session.class_id}:${session.session_date}`;
                const status = draftStatuses[key] ?? session.status;
                return (
                  <tr key={key}>
                    <td>{session.class_name}</td>
                    <td>{session.start_time}–{session.end_time}</td>
                    <td>{WEEKDAY_LABELS[session.day_of_week]}</td>
                    <td>{formatScheduleDate(session.session_date)}</td>
                    <td>Phòng {session.room_number}</td>
                    <td>
                      <p className="schedule-primary-teacher">{session.teacher_name}</p>
                      {session.substitute_teacher_name && (
                        <p className="schedule-substitute-note">Dạy thay: {session.substitute_teacher_name}</p>
                      )}
                      <div className="schedule-substitution-controls">
                        <select
                          aria-label={`Chọn giáo viên dạy thay cho ${session.class_name} ngày ${formatScheduleDate(session.session_date)}`}
                          value={draftSubstitutions[key] ?? (session.substitute_teacher_id ? String(session.substitute_teacher_id) : '')}
                          disabled={savingSubstitution === key || staff.length === 0}
                          onChange={(event) => setDraftSubstitutions((current) => ({ ...current, [key]: event.target.value }))}
                        >
                          <option value="">Không dạy thay</option>
                          {staff.map((member) => (
                            <option key={member.id} value={member.id}>{member.full_name}</option>
                          ))}
                        </select>
                        {(draftSubstitutions[key] ?? (session.substitute_teacher_id ? String(session.substitute_teacher_id) : ''))
                          !== (session.substitute_teacher_id ? String(session.substitute_teacher_id) : '') && (
                          <button
                            className="link-btn"
                            type="button"
                            disabled={savingSubstitution === key}
                            onClick={() => saveSubstitution(session)}
                          >
                            {savingSubstitution === key ? 'Đang lưu...' : 'Lưu dạy thay'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="weekly-schedule-status">
                        <select
                          className={`schedule-status-${status}`}
                          aria-label={`Trạng thái ${session.class_name} ngày ${formatScheduleDate(session.session_date)}`}
                          value={status}
                          disabled={savingSession === key}
                          onChange={(event) => setDraftStatuses((current) => ({ ...current, [key]: event.target.value }))}
                        >
                          {SCHEDULE_STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                        {status !== session.status && (
                          <button
                            className="link-btn"
                            type="button"
                            disabled={savingSession === key}
                            onClick={() => saveStatus(session)}
                          >
                            {savingSession === key ? 'Đang lưu...' : 'Lưu'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
