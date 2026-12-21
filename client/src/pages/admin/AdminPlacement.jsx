import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';

export default function AdminPlacement() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [classId, setClassId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [assignedStaff, setAssignedStaff] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [classLoading, setClassLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState({ msg: '', error: false });

  useEffect(() => {
    let active = true;
    Promise.all([api('/admin/classes'), api('/admin/placement-options')])
      .then(([classRows, options]) => {
        if (!active) return;
        setClasses(classRows);
        setStudents(options.students);
        setStaff(options.staff);
        if (classRows[0]) setClassId(String(classRows[0].id));
        if (options.staff[0]) setStaffId(String(options.staff[0].id));
      })
      .catch((err) => { if (active) setState({ msg: err.message, error: true }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!classId) return undefined;
    let active = true;
    setState({ msg: '', error: false });
    setClassLoading(true);
    setAssignedStaff([]);
    setSelectedIds(new Set());
    api(`/admin/classes/${classId}/staff`)
      .then((classStaff) => {
        if (!active) return;
        setAssignedStaff(classStaff);
      })
      .catch((err) => { if (active) setState({ msg: err.message, error: true }); })
      .finally(() => { if (active) setClassLoading(false); });
    return () => { active = false; };
  }, [classId]);

  const availableStudents = useMemo(
    () => students.filter((student) => Number(student.assigned_class_count) === 0),
    [students],
  );
  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return students.filter((student) => student.full_name.toLocaleLowerCase().includes(query));
  }, [students, search]);
  const selectableVisibleStudents = visibleStudents.filter((student) => Number(student.assigned_class_count) === 0);
  const allVisibleSelected = selectableVisibleStudents.length > 0
    && selectableVisibleStudents.every((student) => selectedIds.has(student.id));
  const studentsInClass = students.filter((student) => Number(student.assigned_class_id) === Number(classId)).length;

  function toggleStudent(id) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisibleStudents() {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (allVisibleSelected) selectableVisibleStudents.forEach((student) => next.delete(student.id));
      else selectableVisibleStudents.forEach((student) => next.add(student.id));
      return next;
    });
  }

  async function assign(e) {
    e.preventDefault();
    setSaving(true);
    setState({ msg: '', error: false });
    const studentIds = [...selectedIds];
    try {
      const result = await api(`/admin/classes/${classId}/placement`, {
        method: 'POST',
        body: { staff_id: Number(staffId), student_ids: studentIds },
      });
      const selectedClass = classes.find((cls) => String(cls.id) === classId);
      setStudents((current) => current.map((student) => studentIds.includes(student.id)
        ? {
          ...student,
          assigned_class_count: 1,
          assigned_class_id: Number(classId),
          assigned_class_names: selectedClass?.name || '',
        }
        : student));
      const selectedStaff = staff.find((member) => String(member.id) === staffId);
      if (result.staff_assigned && selectedStaff) {
        setAssignedStaff((current) => [...current, selectedStaff]);
      }
      setSelectedIds(new Set());
      setState({
        msg: `Đã xếp thêm ${result.added_students} học sinh. ${result.staff_assigned ? 'Đã phân công giáo viên/nhân sự.' : 'Giáo viên/nhân sự này đã được phân công.'}`,
        error: false,
      });
    } catch (err) {
      try {
        const options = await api('/admin/placement-options');
        setStudents(options.students);
        setState({ msg: err.message, error: true });
      } catch (refreshError) {
        setState({ msg: `${err.message} Không thể làm mới danh sách: ${refreshError.message}`, error: true });
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Đang tải danh sách lớp, học sinh và nhân sự...</p>;

  return (
    <div>
      <p className="muted">Chọn lớp, nhân sự phụ trách và nhiều học sinh rồi xếp cùng lúc. Mỗi học sinh chỉ được xếp một lớp; học sinh đã xếp sẽ có dấu tích và không thể chọn sang lớp khác. Nhân sự hiện tại được giữ nguyên.</p>
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}

      {classes.length === 0 && <p className="muted">Chưa có lớp học.</p>}
      {staff.length === 0 && <p className="notice error">Chưa có tài khoản giáo viên hoặc nhân sự (role user).</p>}
      {classes.length > 0 && staff.length > 0 && (
        <form className="form" onSubmit={assign}>
          <div className="two-col">
            <label>Chọn lớp
              <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={saving}>
                {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
              </select>
            </label>
            <label>Chọn giáo viên / nhân sự
              <select value={staffId} onChange={(e) => setStaffId(e.target.value)} disabled={saving} required>
                {staff.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}
              </select>
            </label>
          </div>

          <div>
            <strong>Nhân sự hiện được phân công:</strong>{' '}
            {classLoading ? 'Đang tải...' : assignedStaff.length ? assignedStaff.map((member) => member.full_name).join(', ') : 'Chưa có'}
          </div>

          <div className="placement-heading">
            <strong>Học sinh: {students.length} · Chưa xếp lớp: {availableStudents.length}</strong>
            <button type="button" className="link-btn" onClick={toggleVisibleStudents} disabled={saving || !selectableVisibleStudents.length}>
              {allVisibleSelected ? 'Bỏ chọn danh sách đang lọc' : 'Chọn danh sách đang lọc'}
            </button>
          </div>
          <input
            type="search"
            aria-label="Tìm học sinh"
            placeholder="Tìm học sinh theo tên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={saving}
          />
          {classLoading && <p>Đang tải danh sách lớp...</p>}
          {!classLoading && (
            <div className="placement-list">
              {visibleStudents.map((student) => (
                <label className="check" key={student.id}>
                  <input
                    type="checkbox"
                    checked={Number(student.assigned_class_count) > 0 || selectedIds.has(student.id)}
                    onChange={() => toggleStudent(student.id)}
                    disabled={saving || Number(student.assigned_class_count) > 0}
                  />
                  {student.full_name}
                  {Number(student.assigned_class_count) > 0 && (
                    <small className="muted"> · Đã xếp: {student.assigned_class_names}</small>
                  )}
                </label>
              ))}
              {visibleStudents.length === 0 && (
                <p className="muted">{students.length ? 'Không tìm thấy học sinh phù hợp.' : 'Chưa có học sinh trong danh sách.'}</p>
              )}
            </div>
          )}
          <p className="muted">Đã chọn {selectedIds.size} học sinh · Lớp này hiện có {studentsInClass} học sinh.</p>
          <button className="btn" type="submit" disabled={saving || classLoading || !classId || !staffId}>
            {saving ? 'Đang xếp lớp...' : 'Xếp học sinh và phân công'}
          </button>
        </form>
      )}
    </div>
  );
}
