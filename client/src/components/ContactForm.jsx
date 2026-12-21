import { useState } from 'react';
import { api } from '../api.js';

export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState({ msg: '', error: false });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api('/contacts', { method: 'POST', body: form });
      setForm({ name: '', email: '', message: '' });
      setState({ msg: 'Đã gửi ý kiến. Trung tâm sẽ phản hồi qua email của bạn.', error: false });
    } catch (err) { setState({ msg: err.message, error: true }); }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>Họ tên<input value={form.name} onChange={set('name')} required /></label>
      <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
      <label>Ý kiến của bạn<textarea rows="5" value={form.message} onChange={set('message')} required /></label>
      <button className="btn" type="submit">Gửi ý kiến</button>
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}
    </form>
  );
}
