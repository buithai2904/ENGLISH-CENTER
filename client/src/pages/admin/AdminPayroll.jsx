import { useEffect, useMemo, useState } from 'react';
import { api, formatMoney } from '../../api.js';

const thisMonth = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7);

export default function AdminPayroll() {
  const [month, setMonth] = useState(thisMonth());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setError('');
    setMessage('');
    setLoading(true);
    setRows([]);
    api(`/admin/payroll?month=${month}`)
      .then((data) => {
        if (active) setRows(data.rows.map((row) => ({ ...row, monthly_rate: String(row.monthly_rate) })));
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month]);

  const totals = useMemo(() => {
    const byTeacher = new Map();
    for (const row of rows) {
      const current = byTeacher.get(row.user_id) || { name: row.teacher_name, amount: 0 };
      current.amount += Number(row.monthly_rate) || 0;
      byTeacher.set(row.user_id, current);
    }
    return [...byTeacher.entries()].map(([id, value]) => ({ id, ...value }));
  }, [rows]);

  const total = totals.reduce((sum, teacher) => sum + teacher.amount, 0);

  function updateRate(index, value) {
    setRows((current) => current.map((row, i) => i === index ? { ...row, monthly_rate: value } : row));
    setMessage('');
  }

  async function saveRates(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await api('/admin/payroll/rates', {
        method: 'PUT',
        body: {
          month,
          rates: rows.map((row) => ({
            class_id: row.class_id,
            user_id: row.user_id,
            monthly_rate: row.monthly_rate === '' ? 0 : Number(row.monthly_rate),
          })),
        },
      });
      setMessage('Đã lưu mức tiền công cho tháng này.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="toolbar">
        <label>Tháng tính công
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
      </div>
      <p className="muted">Số buổi là số ngày có điểm danh riêng biệt của lớp trong tháng. Tiền công được tính theo mức cố định mỗi tháng cho từng nhân sự và lớp.</p>
      {loading && <p>Đang tải bảng tiền công...</p>}
      {error && <p className="notice error" role="status">{error}</p>}
      {message && <p className="notice ok" role="status">{message}</p>}

      <form onSubmit={saveRates}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Giáo viên / nhân sự</th><th>Lớp</th><th>Số buổi</th><th>Tiền công tháng (đ)</th></tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.user_id}-${row.class_id}`}>
                  <td>{row.teacher_name}</td>
                  <td>{row.class_name}</td>
                  <td>{row.sessions}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="2147483647"
                      step="1"
                      aria-label={`Tiền công tháng của ${row.teacher_name}, lớp ${row.class_name}`}
                      value={row.monthly_rate}
                      onChange={(e) => updateRate(index, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan="4" className="muted">Chưa có nhân sự nào được phân công vào lớp.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <button className="btn" type="submit" disabled={loading || saving || rows.length === 0}>
          {saving ? 'Đang lưu...' : 'Lưu mức tiền công'}
        </button>
      </form>

      <h2 className="payroll-total-heading">Tổng tiền công tháng {month}</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Giáo viên / nhân sự</th><th>Tổng tiền công</th></tr></thead>
          <tbody>
            {totals.map((teacher) => (
              <tr key={teacher.id}><td>{teacher.name}</td><td>{formatMoney(teacher.amount)}</td></tr>
            ))}
            {totals.length === 0 && <tr><td colSpan="2" className="muted">Chưa có dữ liệu tiền công.</td></tr>}
            <tr><th>Tổng cộng</th><th>{formatMoney(total)}</th></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
