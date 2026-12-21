import { useEffect, useState } from 'react';
import { api, formatDate, todayLocal } from '../api.js';

const emptyForm = () => ({
  lesson_date: todayLocal(),
  week_number: '1',
  program_name: '',
  unit_name: '',
  lesson_title: '',
  main_content: '',
  vocabulary: '',
});

function sameGroup(first, second, field) {
  if (Number(first.week_number) !== Number(second.week_number)) return false;
  if (field === 'week_number') return true;
  if (first.program_name !== second.program_name) return false;
  return field === 'program_name' || first.unit_name === second.unit_name;
}

export default function TeacherLessons() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [lessons, setLessons] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState({ msg: '', error: false });

  useEffect(() => {
    api('/attendance/classes')
      .then((rows) => {
        setClasses(rows);
        if (rows[0]) setClassId(String(rows[0].id));
      })
      .catch((err) => setState({ msg: err.message, error: true }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!classId) return undefined;
    let active = true;
    setLessonsLoading(true);
    setState({ msg: '', error: false });
    api(`/teacher/lessons?class_id=${classId}`)
      .then((rows) => { if (active) setLessons(rows); })
      .catch((err) => { if (active) setState({ msg: err.message, error: true }); })
      .finally(() => { if (active) setLessonsLoading(false); });
    return () => { active = false; };
  }, [classId]);

  function setField(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  }

  function selectClass(event) {
    setClassId(event.target.value);
    setEditingId(null);
    setForm(emptyForm());
  }

  function editLesson(lesson) {
    setClassId(String(lesson.class_id));
    setEditingId(lesson.id);
    setForm({
      lesson_date: lesson.lesson_date,
      week_number: String(lesson.week_number),
      program_name: lesson.program_name,
      unit_name: lesson.unit_name || '',
      lesson_title: lesson.lesson_title,
      main_content: lesson.main_content,
      vocabulary: lesson.vocabulary || '',
    });
    setState({ msg: '', error: false });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm());
    setState({ msg: '', error: false });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setState({ msg: '', error: false });
    try {
      await api(editingId ? `/teacher/lessons/${editingId}` : '/teacher/lessons', {
        method: editingId ? 'PUT' : 'POST',
        body: { ...form, class_id: Number(classId) },
      });
      setEditingId(null);
      setForm(emptyForm());
      try {
        setLessons(await api(`/teacher/lessons?class_id=${classId}`));
        setState({ msg: 'Đã lưu chương trình dạy.', error: false });
      } catch (err) {
        setState({ msg: `Đã lưu nhưng không tải lại được danh sách: ${err.message}`, error: true });
      }
    } catch (err) {
      setState({ msg: err.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  async function removeLesson(id) {
    if (!window.confirm('Xóa chương trình dạy này?')) return;
    try {
      await api(`/teacher/lessons/${id}`, { method: 'DELETE' });
      setLessons((current) => current.filter((lesson) => lesson.id !== id));
      if (editingId === id) cancelEdit();
      setState({ msg: 'Đã xóa chương trình dạy.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    }
  }

  function rowSpan(index, field) {
    if (index > 0 && sameGroup(lessons[index - 1], lessons[index], field)) return 0;
    let span = 1;
    while (index + span < lessons.length && sameGroup(lessons[index], lessons[index + span], field)) span += 1;
    return span;
  }

  if (loading) return <div className="container section">Đang tải danh sách lớp...</div>;

  return (
    <div className="container section">
      <h1>Chương trình dạy</h1>
      <p className="muted">Nhật ký chỉ hiển thị với giáo viên được phân công lớp và quản trị viên.</p>
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}
      {classes.length === 0 && <p className="notice error">Bạn chưa được phân công lớp nào.</p>}
      {classes.length > 0 && (
        <>
          <label className="inline-label">Lớp học
            <select value={classId} onChange={selectClass} disabled={saving || editingId !== null}>
              {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
            </select>
          </label>
          <form className="form panel" onSubmit={save}>
            <h2>{editingId ? 'Chỉnh sửa buổi dạy' : 'Thêm buổi dạy'}</h2>
            <div className="two-col">
              <label>Ngày dạy
                <input type="date" value={form.lesson_date} onChange={setField('lesson_date')} required />
              </label>
              <label>Tuần trong kế hoạch
                <input type="number" min="1" max="99" value={form.week_number} onChange={setField('week_number')} required />
              </label>
            </div>
            <div className="two-col">
              <label>Giáo trình
                <input value={form.program_name} onChange={setField('program_name')} maxLength="150" required />
              </label>
              <label>Unit
                <input value={form.unit_name} onChange={setField('unit_name')} maxLength="150" />
              </label>
            </div>
            <label>Lesson / Bài học
              <input value={form.lesson_title} onChange={setField('lesson_title')} maxLength="200" required />
            </label>
            <label>Nội dung chính / Grammar - structure
              <textarea rows="4" value={form.main_content} onChange={setField('main_content')} maxLength="5000" required />
            </label>
            <label>New words / Từ vựng mới
              <textarea rows="3" value={form.vocabulary} onChange={setField('vocabulary')} maxLength="5000" />
            </label>
            <div className="hero-actions">
              <button className="btn" type="submit" disabled={saving || lessonsLoading}>
                {saving ? 'Đang lưu...' : editingId ? 'Lưu chỉnh sửa' : 'Lưu buổi dạy'}
              </button>
              {editingId !== null && <button className="btn secondary" type="button" onClick={cancelEdit}>Hủy chỉnh sửa</button>}
            </div>
          </form>

          <h2>Lịch sử chương trình dạy</h2>
          {lessonsLoading && <p>Đang tải...</p>}
          {!lessonsLoading && lessons.length === 0 && <p className="muted">Chưa có buổi dạy nào được ghi lại cho lớp này.</p>}
          {!lessonsLoading && lessons.length > 0 && (
            <div className="table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th rowSpan="2">Tuần</th>
                    <th rowSpan="2">Buổi</th>
                    <th rowSpan="2">Giáo trình</th>
                    <th rowSpan="2">Unit</th>
                    <th rowSpan="2">Lesson</th>
                    <th colSpan="2">Content</th>
                    <th rowSpan="2">Thao tác</th>
                  </tr>
                  <tr><th>New words</th><th>Grammar / structure</th></tr>
                </thead>
                <tbody>
                  {lessons.map((lesson, index) => {
                    const weekSpan = rowSpan(index, 'week_number');
                    const programSpan = rowSpan(index, 'program_name');
                    const unitSpan = rowSpan(index, 'unit_name');
                    return (
                      <tr key={lesson.id}>
                        {weekSpan > 0 && <td rowSpan={weekSpan}>{lesson.week_number}</td>}
                        <td>{formatDate(lesson.lesson_date)}</td>
                        {programSpan > 0 && <td rowSpan={programSpan}>{lesson.program_name}</td>}
                        {unitSpan > 0 && <td rowSpan={unitSpan}>{lesson.unit_name}</td>}
                        <td>{lesson.lesson_title}</td>
                        <td className="lesson-text">{lesson.vocabulary || '—'}</td>
                        <td className="lesson-text">{lesson.main_content}</td>
                        <td>
                          <button className="link-btn" onClick={() => editLesson(lesson)}>Sửa</button>
                          {' · '}
                          <button className="link-btn danger" onClick={() => removeLesson(lesson.id)}>Xóa</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
