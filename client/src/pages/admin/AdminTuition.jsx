import { useEffect, useMemo, useRef, useState } from 'react';
import { api, formatMoney } from '../../api.js';
import { STATUS } from '../Attendance.jsx';

export default function AdminTuition({ month, onMonthChange, onBack, initialClassId }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(initialClassId ? String(initialClassId) : '');
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const monthRef = useRef(month);

  useEffect(() => {
    let active = true;
    api('/admin/classes')
      .then((classRows) => {
        if (!active) return;
        setClasses(classRows);
        setClassId((current) => {
          const preferred = initialClassId ? String(initialClassId) : current;
          return classRows.some((item) => String(item.id) === preferred) ? preferred : '';
        });
      })
      .catch((err) => { if (active) setClassesError(err.message); })
      .finally(() => { if (active) setClassesLoading(false); });
    return () => { active = false; };
  }, [initialClassId]);

  useEffect(() => {
    monthRef.current = month;
    let active = true;
    setLoading(true);
    setRows([]);
    setError('');
    setMessage('');
    const query = new URLSearchParams({ month });
    if (classId) query.set('class_id', classId);
    api(`/admin/tuition?${query}`)
      .then((data) => {
        if (active) setRows(data.rows.map((row) => ({
          ...row,
          sessions: Number(row.sessions),
          fee_per_session: Number(row.fee_per_session),
          amount: Number(row.tuition_amount),
          status: row.status,
          saved_status: row.status,
        })));
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month, classId]);

  const totals = useMemo(() => rows.reduce((result, row) => {
    result.amount += row.amount;
    if (row.saved_status === 'paid') result.paid += row.amount;
    return result;
  }, { amount: 0, paid: 0 }), [rows]);

  const classTotals = useMemo(() => {
    const byClass = new Map();
    for (const row of rows) {
      const current = byClass.get(row.class_id) || {
        class_id: row.class_id,
        class_name: row.class_name,
        students: 0,
        amount: 0,
        paid: 0,
      };
      current.students += 1;
      current.amount += row.amount;
      if (row.saved_status === 'paid') current.paid += row.amount;
      byClass.set(row.class_id, current);
    }
    return [...byClass.values()];
  }, [rows]);

  function changeStatus(studentId, status) {
    setRows((current) => current.map((row) => row.student_id === studentId ? { ...row, status } : row));
    setMessage('');
  }

  async function showStudentDetail(row) {
    setDetailLoading(true);
    setDetailError('');
    try {
      const sessions = await api(`/admin/attendance/student/${row.student_id}?month=${month}`);
      setDetail({ student: row, sessions });
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveStatus(row) {
    const savedMonth = month;
    setSavingId(row.student_id);
    setError('');
    setMessage('');
    try {
      await api(`/admin/tuition/${row.student_id}/payment`, {
        method: 'PUT',
        body: { month: savedMonth, status: row.status },
      });
      if (monthRef.current === savedMonth) {
        setRows((current) => current.map((item) => item.student_id === row.student_id
          ? { ...item, saved_status: row.status }
          : item));
        setMessage(`Đã cập nhật trạng thái thu tiền của ${row.full_name}.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      {detail ? (
        <section className="detail-box">
          <button className="link-btn" type="button" onClick={() => setDetail(null)}>← Quay lại bảng học phí</button>
          <h2>{detail.student.full_name} · tháng {month}</h2>
          <p>
            Lớp: <strong>{detail.student.class_name}</strong> ·
            {' '}Học phí: <strong>{formatMoney(detail.student.amount)}</strong>
            {' '}({detail.student.sessions} buổi có mặt × {formatMoney(detail.student.fee_per_session)}/buổi)
          </p>
          <p>Trạng thái thu tiền: <strong>{detail.student.saved_status === 'paid' ? 'Đã thu' : 'Chưa thu'}</strong></p>
          {detail.sessions.length === 0 ? <p className="muted">Chưa có buổi học nào được ghi nhận trong tháng.</p> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Ngày học</th><th>Trạng thái</th><th>Học phí tính</th></tr></thead>
                <tbody>
                  {detail.sessions.map((session, index) => (
                    <tr key={`${session.period_date}-${index}`}>
                      <td>{session.period_date}</td>
                      <td><span className={`chip ${session.status}`}>{STATUS[session.status].mark} {STATUS[session.status].label}</span></td>
                      <td>{formatMoney(session.status === 'present' ? detail.student.fee_per_session : 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <>
          <button className="link-btn" type="button" onClick={onBack}>← Quay lại tổng hợp điểm danh</button>
          <h2 className="payroll-total-heading">Tổng hợp học phí học sinh</h2>
          <div className="toolbar">
            <label>Lớp
              <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={classesLoading}>
                <option value="">Tất cả học sinh</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Tháng tính học phí
              <input type="month" value={month} onChange={(e) => onMonthChange(e.target.value)} />
            </label>
          </div>
          <p className="muted">Học phí mỗi học sinh được tính bằng số buổi có mặt nhân với học phí mỗi buổi của lớp.</p>
          {loading && <p>Đang tải bảng học phí...</p>}
          {(classesError || error) && <p className="notice error" role="status">{classesError || error}</p>}
          {message && <p className="notice ok" role="status">{message}</p>}

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Học sinh</th><th>Lớp</th><th>Số buổi có mặt</th><th>Học phí/buổi</th><th>Thành tiền</th><th>Trạng thái thu tiền</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.student_id}>
                    <td>{row.full_name}</td>
                    <td>{row.class_name}</td>
                    <td>{row.sessions}</td>
                    <td>{formatMoney(row.fee_per_session)}</td>
                    <td>{formatMoney(row.amount)}</td>
                    <td>
                      <div className="payment-status">
                        <select
                          aria-label={`Trạng thái thu tiền của ${row.full_name}`}
                          value={row.status}
                          onChange={(e) => changeStatus(row.student_id, e.target.value)}
                          disabled={savingId === row.student_id}
                        >
                          <option value="paid">Đã thu</option>
                          <option value="unpaid">Chưa thu</option>
                        </select>
                        <button
                          className="link-btn"
                          type="button"
                          onClick={() => saveStatus(row)}
                          disabled={savingId === row.student_id || row.status === row.saved_status}
                        >
                          {savingId === row.student_id ? 'Đang lưu...' : 'Lưu'}
                        </button>
                      </div>
                    </td>
                    <td><button className="link-btn" type="button" onClick={() => showStudentDetail(row)}>Xem từng buổi</button></td>
                  </tr>
                ))}
                {!loading && !classesError && !error && rows.length === 0 && <tr><td colSpan="7" className="muted">Không có học sinh trong lớp/tháng đã chọn.</td></tr>}
              </tbody>
            </table>
          </div>

          <h3>Tổng học phí theo lớp</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Lớp</th><th>Số học sinh</th><th>Tổng học phí</th><th>Đã thu</th><th>Còn phải thu</th></tr></thead>
              <tbody>
                {classTotals.map((item) => (
                  <tr key={item.class_id}>
                    <td>{item.class_name}</td>
                    <td>{item.students}</td>
                    <td>{formatMoney(item.amount)}</td>
                    <td>{formatMoney(item.paid)}</td>
                    <td>{formatMoney(item.amount - item.paid)}</td>
                  </tr>
                ))}
                {!loading && !classesError && !error && classTotals.length === 0 && (
                  <tr><td colSpan="5" className="muted">Chưa có số liệu học phí theo lớp.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="tuition-totals">
            <p>Tổng học phí: <strong>{formatMoney(totals.amount)}</strong></p>
            <p>Đã thu: <strong>{formatMoney(totals.paid)}</strong></p>
            <p>Còn phải thu: <strong>{formatMoney(totals.amount - totals.paid)}</strong></p>
          </div>
        </>
      )}
      {detailLoading && <p>Đang tải các buổi học...</p>}
      {detailError && <p className="notice error" role="status">{detailError}</p>}
    </div>
  );
}
