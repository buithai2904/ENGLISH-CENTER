import { Fragment, useEffect, useState } from 'react';
import { api, todayLocal } from '../api.js';
import { useAuth } from '../auth.jsx';
import Attendance from './Attendance.jsx';
import {
  endOfWeek,
  formatScheduleDate,
  mondayOf,
  SCHEDULE_STATUS_LABELS,
  shiftWeek,
  WEEKDAY_LABELS,
} from '../schedule.js';

export default function TeacherSchedule() {
  const { user } = useAuth();
  const [week, setWeek] = useState(() => mondayOf(todayLocal()));
  const [sessions, setSessions] = useState([]);
  const [attendanceKey, setAttendanceKey] = useState('');
  const [unscheduledClasses, setUnscheduledClasses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingSession, setSavingSession] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setMessage('');
    setSessions([]);
    setAttendanceKey('');
    setUnscheduledClasses(0);
    api(`/teacher/schedule?week=${week}`)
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

  async function markSession(session, status) {
    const key = `${session.class_id}:${session.session_date}`;
    setSavingSession(key);
    setError('');
    setMessage('');
    try {
      await api(`/teacher/schedule/${session.class_id}/${session.session_date}`, {
        method: 'PUT',
        body: { status },
      });
      setSessions((current) => current.map((item) => (
        item.class_id === session.class_id && item.session_date === session.session_date
          ? { ...item, status }
          : item
      )));
      setMessage(`Đã cập nhật trạng thái lớp ${session.class_name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSession('');
    }
  }

  return (
    <div className="container section">
      <div className="weekly-schedule-heading">
        <div>
          <p className="eyebrow on-paper">GIÁO VIÊN</p>
          <h1 className="teacher-schedule-title">Lịch dạy của {user?.full_name || 'tôi'}</h1>
          <p className="muted">Lịch lớp được phân công và dạy thay. Mở Điểm danh tại từng buổi; sau giờ học, chọn Đã dạy hoặc Hoãn.</p>
        </div>
        <div className="weekly-schedule-controls">
          <button className="btn secondary" type="button" disabled={Boolean(attendanceKey)} onClick={() => setWeek((current) => shiftWeek(current, -1))}>
            ← Tuần trước
          </button>
          <label>
            <span className="visually-hidden">Chọn tuần theo ngày</span>
            <input type="date" value={week} disabled={Boolean(attendanceKey)} onChange={(event) => changeWeek(event.target.value)} />
          </label>
          <button className="btn secondary" type="button" disabled={Boolean(attendanceKey)} onClick={() => setWeek((current) => shiftWeek(current, 1))}>
            Tuần sau →
          </button>
          <button className="link-btn" type="button" disabled={Boolean(attendanceKey)} onClick={() => setWeek(mondayOf(todayLocal()))}>
            Tuần này
          </button>
        </div>
      </div>

      <p className="weekly-schedule-range">
        Tuần từ <strong>{formatScheduleDate(week)}</strong> đến <strong>{formatScheduleDate(endOfWeek(week))}</strong>
      </p>
      {unscheduledClasses > 0 && (
        <p className="notice error" role="status">
          Có {unscheduledClasses} lớp được phân công chưa có lịch đầy đủ. Vui lòng liên hệ quản trị viên.
        </p>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      {message && <p className="notice ok" role="status">{message}</p>}
      {loading && <p>Đang tải lịch dạy...</p>}
      {!loading && !error && sessions.length === 0 && (
        <p className="muted">Bạn chưa có buổi học nào được xếp trong tuần này.</p>
      )}
      {!loading && !error && sessions.length > 0 && (
        <div className="table-wrap">
          <table className="weekly-schedule-table teacher-weekly-schedule-table">
            <thead>
              <tr>
                <th>Lớp học</th>
                <th>Giờ</th>
                <th>Thứ</th>
                <th>Ngày</th>
                <th>Phòng</th>
                <th>Điểm danh</th>
                <th>Xác nhận buổi học</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const key = `${session.class_id}:${session.session_date}`;
                const attendanceOpen = attendanceKey === key;
                return (
                  <Fragment key={key}>
                    <tr key={key}>
                      <td>
                        {session.class_name}
                        {session.is_substitute && (
                          <small className="schedule-substitute-note">Dạy thay cho: {session.teacher_name}</small>
                        )}
                      </td>
                      <td>{session.start_time}–{session.end_time}</td>
                      <td>{WEEKDAY_LABELS[session.day_of_week]}</td>
                      <td>{formatScheduleDate(session.session_date)}</td>
                      <td>Phòng {session.room_number}</td>
                      <td>
                        <button
                          className="btn secondary"
                          type="button"
                          aria-expanded={attendanceOpen}
                          disabled={Boolean(attendanceKey)}
                          onClick={() => setAttendanceKey(key)}
                        >
                          {attendanceOpen ? 'Đang điểm danh' : 'Điểm danh'}
                        </button>
                      </td>
                      <td>
                        <div className="teacher-session-status">
                          <span className={`schedule-chip schedule-chip-${session.status}`}>
                            {SCHEDULE_STATUS_LABELS[session.status] || session.status}
                          </span>
                          <div className="teacher-status-options">
                            {[
                              ['taught', 'Đã dạy'],
                              ['postponed', 'Hoãn'],
                            ].map(([status, label]) => (
                              <button
                                key={status}
                                type="button"
                                className={`teacher-status-button ${session.status === status ? 'selected' : ''}`}
                                aria-pressed={session.status === status}
                                aria-label={`${label}: ${session.class_name}, ${formatScheduleDate(session.session_date)}`}
                                disabled={session.status === status || savingSession === key}
                                onClick={() => markSession(session, status)}
                              >
                                {savingSession === key && session.status !== status
                                  ? 'Đang lưu...'
                                  : label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                    {attendanceOpen && (
                      <tr key={`${key}:attendance`}>
                        <td colSpan="7">
                          <Attendance
                            key={key}
                            session={session}
                            onClose={() => setAttendanceKey('')}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
