import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function EnrollmentForm({ classId, classOptions, compact = false }) {
  const [form, setForm] = useState({ student_name: '', age: '', parent_name: '', parent_phone: '', class_id: '' });
  const [state, setState] = useState({ msg: '', error: false });
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm((current) => ({ ...current, [k]: e.target.value }));

  useEffect(() => {
    if (!classId && classOptions?.length && !form.class_id) {
      setForm((current) => ({ ...current, class_id: String(classOptions[0].id) }));
    }
  }, [classId, classOptions, form.class_id]);

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedClassId = classId || form.class_id;
      if (!selectedClassId) throw new Error('Vui lòng chọn lớp đăng ký');
      await api(`/classes/${selectedClassId}/enrollment-requests`, { method: 'POST', body: form });
      setForm((current) => ({ ...current, student_name: '', age: '', parent_name: '', parent_phone: '' }));
      setState({ msg: 'Đăng ký đã được gửi đến trung tâm và đang chờ duyệt.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={`enrollment${compact ? ' enrollment-compact' : ''}`}>
      {!compact && <>
        <h2>Đăng ký nhập học</h2>
        <p className="muted">Phụ huynh vui lòng điền thông tin. Trung tâm sẽ liên hệ sau khi xem đăng ký.</p>
      </>}
      <form className={`form${compact ? ' popup-enrollment-form' : ''}`} onSubmit={submit}>
        {classOptions && (
          <label>Lớp đăng ký
            <select value={form.class_id} onChange={set('class_id')} required>
              {classOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        <div className="two-col">
          <label>Tên học sinh
            <input value={form.student_name} onChange={set('student_name')} maxLength="100" autoComplete="name" required />
          </label>
          <label>Tuổi
            <input type="number" min="1" max="100" step="1" value={form.age} onChange={set('age')} required />
          </label>
        </div>
        <div className="two-col">
          <label>Tên bố/mẹ<input value={form.parent_name} onChange={set('parent_name')} maxLength="100" required /></label>
          <label>Điện thoại bố/mẹ
            <input type="tel" value={form.parent_phone} onChange={set('parent_phone')} maxLength="20" autoComplete="tel" required />
          </label>
        </div>
        <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Đang gửi...' : 'Đăng ký'}</button>
        {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}
      </form>
    </section>
  );
}
