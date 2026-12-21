import { useEffect, useState } from 'react';
import { api, formatDate } from '../../api.js';

const thisMonth = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7);

export default function AdminTeacherLessons() {
  const [month, setMonth] = useState(thisMonth());
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/admin/teacher-lessons?month=${month}`)
      .then((rows) => { if (active) setLessons(rows); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month]);

  return (
    <div>
      <label className="inline-label">Tháng
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </label>
      {error && <p className="notice error" role="status">{error}</p>}
      {loading && <p>Đang tải chương trình dạy...</p>}
      {!loading && !error && lessons.length === 0 && <p className="muted">Chưa có chương trình dạy trong tháng này.</p>}
      {!loading && lessons.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Tuần</th><th>Buổi</th><th>Giáo viên</th><th>Lớp</th><th>Giáo trình</th><th>Unit</th><th>Lesson</th><th>New words</th><th>Grammar / structure</th></tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => (
                <tr key={lesson.id}>
                  <td>{lesson.week_number}</td>
                  <td>{formatDate(lesson.lesson_date)}</td>
                  <td>{lesson.teacher_name}</td>
                  <td>{lesson.class_name}</td>
                  <td>{lesson.program_name}</td>
                  <td>{lesson.unit_name}</td>
                  <td>{lesson.lesson_title}</td>
                  <td className="lesson-text">{lesson.vocabulary || '—'}</td>
                  <td className="lesson-text">{lesson.main_content}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
