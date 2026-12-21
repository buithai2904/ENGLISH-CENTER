import { useEffect, useState } from 'react';
import { api } from '../../api.js';

const EMPTY_CLASS = {
  name: '',
  teacher_id: '',
  fee: '',
  days_of_week: [],
  start_time: '',
  end_time: '',
  room_number: '',
  description: '',
  gallery_columns: '3',
  is_promoted: false,
};
const MAX_CLASS_IMAGE_BYTES = 2 * 1024 * 1024;
const CLASS_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const WEEKDAYS = [
  ['1', 'Thứ 2'],
  ['2', 'Thứ 3'],
  ['3', 'Thứ 4'],
  ['4', 'Thứ 5'],
  ['5', 'Thứ 6'],
  ['6', 'Thứ 7'],
  ['7', 'Chủ nhật'],
];

function ScheduleFields({ values, onChange, onDayChange }) {
  return (
    <>
      <div className="two-col">
        <fieldset className="schedule-weekdays">
          <legend>Ngày học (chọn một hoặc nhiều thứ)</legend>
          <div className="schedule-weekday-options">
            {WEEKDAYS.map(([value, label]) => (
              <label className="check" key={value}>
                <input
                  type="checkbox"
                  checked={(values.days_of_week || []).map(Number).includes(Number(value))}
                  onChange={(event) => onDayChange(Number(value), event.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label>Phòng học
          <select value={values.room_number ?? ''} onChange={onChange('room_number')} required>
            <option value="">Chọn phòng</option>
            {[1, 2, 3].map((room) => <option key={room} value={room}>Phòng {room}</option>)}
          </select>
        </label>
      </div>
      <div className="two-col">
        <label>Giờ vào lớp
          <input type="time" value={values.start_time ?? ''} onChange={onChange('start_time')} required />
        </label>
        <label>Giờ hết tiết
          <input type="time" value={values.end_time ?? ''} onChange={onChange('end_time')} required />
        </label>
      </div>
    </>
  );
}

export default function AdminClasses() {
  const [classes, setClasses] = useState([]);
  const [id, setId] = useState('');
  const [form, setForm] = useState(null);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newClass, setNewClass] = useState({ ...EMPTY_CLASS });
  const [teachers, setTeachers] = useState([]);
  const [classImages, setClassImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [students, setStudents] = useState([]);
  const [newStu, setNewStu] = useState({ full_name: '', age: '', parent_name: '', parent_phone: '' });
  const [state, setState] = useState({ msg: '', error: false });

  const loadClasses = async () => {
    const rows = await api('/admin/classes');
    setClasses(rows);
    return rows;
  };

  useEffect(() => {
    loadClasses()
      .then((classRows) => {
        if (classRows[0]) setId(String(classRows[0].id));
      })
      .catch((err) => setState({ msg: err.message, error: true }));
    api('/admin/placement-options')
      .then((options) => {
        setTeachers(options.staff);
      })
      .catch((err) => setState({ msg: err.message, error: true }));
  }, []);

  const loadStudents = () => api(`/admin/classes/${id}/students`).then(setStudents);
  useEffect(() => {
    if (!id) return;
    const c = classes.find((x) => String(x.id) === id);
    if (c) {
      const teacher = teachers.find((member) => member.full_name === c.teacher_name);
      setForm({
        ...c,
        teacher_id: teacher ? String(teacher.id) : '',
        days_of_week: (c.days_of_week || []).map(Number),
        start_time: c.start_time ? c.start_time.slice(0, 5) : '',
        end_time: c.end_time ? c.end_time.slice(0, 5) : '',
        room_number: c.room_number == null ? '' : String(c.room_number),
        is_promoted: !!c.is_promoted,
      });
    }
    loadStudents();
  }, [id, classes, teachers]);

  useEffect(() => {
    setClassImages([]);
    if (!id) return;
    api(`/classes/${id}/images`)
      .then(setClassImages)
      .catch((err) => setState({ msg: err.message, error: true }));
  }, [id]);

  const set = (k) => (e) => setForm((current) => ({ ...current, [k]: e.target.value }));
  const toggleFormDay = (day, checked) => setForm((current) => {
    const days = new Set((current.days_of_week || []).map(Number));
    if (checked) days.add(day);
    else days.delete(day);
    return { ...current, days_of_week: [...days].sort((a, b) => a - b) };
  });
  const setTeacher = (e) => {
    const teacher = teachers.find((member) => String(member.id) === e.target.value);
    setForm((current) => ({ ...current, teacher_id: e.target.value, teacher_name: teacher?.full_name || '' }));
  };

  const setNewClassField = (field) => (e) => {
    const value = field === 'is_promoted' ? e.target.checked : e.target.value;
    setNewClass((current) => ({ ...current, [field]: value }));
  };
  const toggleNewClassDay = (day, checked) => setNewClass((current) => {
    const days = new Set((current.days_of_week || []).map(Number));
    if (checked) days.add(day);
    else days.delete(day);
    return { ...current, days_of_week: [...days].sort((a, b) => a - b) };
  });

  async function createClass(e) {
    e.preventDefault();
    if (!newClass.days_of_week.length) {
      setState({ msg: 'Chọn ít nhất một ngày học trong tuần.', error: true });
      return;
    }
    setCreating(true);
    try {
      const result = await api('/admin/classes', {
        method: 'POST',
        body: {
          ...newClass,
          teacher_id: Number(newClass.teacher_id),
          fee: Number(newClass.fee),
          gallery_columns: Number(newClass.gallery_columns),
          days_of_week: newClass.days_of_week.map(Number),
          room_number: Number(newClass.room_number),
        },
      });
      await loadClasses();
      setId(String(result.id));
      setNewClass({ ...EMPTY_CLASS });
      setShowCreateForm(false);
      setState({ msg: 'Đã tạo lớp học mới.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    } finally {
      setCreating(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (!form.days_of_week.length) {
      setState({ msg: 'Chọn ít nhất một ngày học trong tuần.', error: true });
      return;
    }
    try {
      await api(`/admin/classes/${id}`, {
        method: 'PUT',
        body: {
          ...form,
          teacher_id: Number(form.teacher_id),
          fee: Number(form.fee),
          gallery_columns: Number(form.gallery_columns),
          days_of_week: form.days_of_week.map(Number),
          room_number: Number(form.room_number),
        },
      });
      await loadClasses();
      setState({ msg: 'Đã lưu nội dung lớp học.', error: false });
    } catch (err) { setState({ msg: err.message, error: true }); }
  }

  async function addClassImage(e) {
    e.preventDefault();
    const uploadForm = e.currentTarget;
    const file = uploadForm.elements.class_image.files?.[0];
    if (!file) {
      setState({ msg: 'Chọn ảnh cần tải lên.', error: true });
      return;
    }
    if (!CLASS_IMAGE_TYPES.includes(file.type)) {
      setState({ msg: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.', error: true });
      return;
    }
    if (file.size > MAX_CLASS_IMAGE_BYTES) {
      setState({ msg: 'Ảnh phải nhỏ hơn hoặc bằng 2 MB.', error: true });
      return;
    }

    setUploadingImage(true);
    try {
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== 'string') {
            reject(new Error('Không đọc được tệp ảnh.'));
            return;
          }
          resolve(reader.result);
        };
        reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
        reader.readAsDataURL(file);
      });
      await api(`/admin/classes/${id}/images`, { method: 'POST', body: { image_data: imageData } });
      setClassImages(await api(`/classes/${id}/images`));
      uploadForm.reset();
      setState({ msg: 'Đã thêm ảnh vào trang giới thiệu lớp.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    } finally {
      setUploadingImage(false);
    }
  }

  async function removeClassImage(imageId) {
    if (!window.confirm('Xóa ảnh này khỏi trang giới thiệu lớp?')) return;
    try {
      await api(`/admin/classes/${id}/images/${imageId}`, { method: 'DELETE' });
      setClassImages(await api(`/classes/${id}/images`));
      setState({ msg: 'Đã xóa ảnh khỏi trang giới thiệu lớp.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    }
  }

  async function addStudent(e) {
    e.preventDefault();
    try {
      await api(`/admin/classes/${id}/students`, { method: 'POST', body: newStu });
      setNewStu({ full_name: '', age: '', parent_name: '', parent_phone: '' });
      loadStudents();
    } catch (err) { setState({ msg: err.message, error: true }); }
  }

  async function removeStudent(sid) {
    if (!window.confirm('Xóa học sinh này khỏi lớp?')) return;
    await api(`/admin/classes/${id}/students/${sid}`, { method: 'DELETE' });
    loadStudents();
  }

  return (
    <div>
      <div className="placement-heading">
        <h2>Quản lý lớp học</h2>
        <button className="btn secondary" type="button" onClick={() => setShowCreateForm((shown) => !shown)}>
          {showCreateForm ? 'Đóng form tạo lớp' : 'Tạo lớp mới'}
        </button>
      </div>
      {showCreateForm && (
        <form className="form panel" onSubmit={createClass}>
          <h3>Thông tin lớp mới</h3>
          <label>Tên lớp<input value={newClass.name} onChange={setNewClassField('name')} required /></label>
          <div className="two-col">
            <label>Giáo viên
              <select value={newClass.teacher_id} onChange={setNewClassField('teacher_id')} required disabled={!teachers.length || creating}>
                <option value="">Chọn giáo viên</option>
                {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>)}
              </select>
            </label>
            <label>Học phí (đ/buổi)
              <input type="number" min="0" value={newClass.fee} onChange={setNewClassField('fee')} required />
            </label>
          </div>
          <ScheduleFields values={newClass} onChange={setNewClassField} onDayChange={toggleNewClassDay} />
          <label>Bố cục ảnh
            <select value={newClass.gallery_columns} onChange={setNewClassField('gallery_columns')}>
              <option value="2">2 ảnh mỗi hàng</option>
              <option value="3">3 ảnh mỗi hàng</option>
              <option value="4">4 ảnh mỗi hàng</option>
            </select>
          </label>
          <label>Nội dung giới thiệu lớp<textarea rows="10" maxLength="20000" value={newClass.description} onChange={setNewClassField('description')} required /></label>
          <label className="check">
            <input type="checkbox" checked={newClass.is_promoted} onChange={setNewClassField('is_promoted')} />
            Dùng lớp này cho popup quảng cáo ở trang chủ
          </label>
          <button className="btn" type="submit" disabled={creating || !teachers.length}>
            {creating ? 'Đang tạo lớp...' : 'Tạo lớp'}
          </button>
        </form>
      )}

      <label className="inline-label">Chọn lớp
        <select value={id} onChange={(e) => setId(e.target.value)} disabled={!classes.length}>
          {!classes.length && <option value="">Chưa có lớp</option>}
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      {form && (
        <form className="form" onSubmit={save}>
          <h2>Nội dung trang lớp học</h2>
          <label>Tên lớp<input value={form.name} onChange={set('name')} required /></label>
          <div className="two-col">
            <label>Giáo viên
              <select value={form.teacher_id} onChange={setTeacher} required>
                <option value="">Chọn giáo viên</option>
                {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>)}
              </select>
            </label>
            <label>Học phí (đ/buổi)<input type="number" min="0" value={form.fee} onChange={set('fee')} required /></label>
          </div>
          <ScheduleFields values={form} onChange={set} onDayChange={toggleFormDay} />
          <label>Bố cục ảnh
            <select value={String(form.gallery_columns || 3)} onChange={set('gallery_columns')}>
              <option value="2">2 ảnh mỗi hàng</option>
              <option value="3">3 ảnh mỗi hàng</option>
              <option value="4">4 ảnh mỗi hàng</option>
            </select>
          </label>
          <label>Nội dung giới thiệu lớp<textarea rows="12" maxLength="20000" value={form.description} onChange={set('description')} required /></label>
          <label className="check"><input type="checkbox" checked={form.is_promoted} onChange={(e) => setForm({ ...form, is_promoted: e.target.checked })} />
            Dùng lớp này cho popup quảng cáo ở trang chủ</label>
          <button className="btn" type="submit" disabled={!teachers.length}>Lưu thay đổi</button>
        </form>
      )}
      {form && (
        <section className="class-image-manager panel">
          <h3>Ảnh trong trang giới thiệu lớp</h3>
          <p className="muted">Tải ảnh JPEG, PNG hoặc WebP (tối đa 2 MB mỗi ảnh). Ảnh sẽ xuất hiện cùng bài giới thiệu lớp.</p>
          <form className="form" onSubmit={addClassImage}>
            <label>Thêm ảnh học sinh
              <input type="file" name="class_image" accept="image/jpeg,image/png,image/webp" required />
            </label>
            <button className="btn" type="submit" disabled={uploadingImage}>
              {uploadingImage ? 'Đang tải ảnh...' : 'Thêm ảnh'}
            </button>
          </form>
          {classImages.length > 0
            ? <div className="admin-class-images">
              {classImages.map((image, index) => (
                <figure key={image.id}>
                  <img src={image.url} alt={`Ảnh ${index + 1} của lớp ${form.name}`} />
                  <button className="link-btn danger" type="button" onClick={() => removeClassImage(image.id)}>Xóa ảnh</button>
                </figure>
              ))}
            </div>
            : <p className="muted">Chưa có ảnh nào được thêm cho lớp này.</p>}
        </section>
      )}
      {!teachers.length && <p className="muted">Chưa có tài khoản giáo viên hoặc nhân sự để phân công.</p>}
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}

      {id && (
        <>
          <h2>Học sinh trong lớp ({students.length})</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Họ tên</th><th>Tuổi</th><th>Phụ huynh</th><th>Điện thoại</th><th></th></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>{s.full_name}</td><td>{s.age ?? '—'}</td><td>{s.parent_name}</td><td>{s.parent_phone}</td>
                    <td><button className="link-btn danger" onClick={() => removeStudent(s.id)}>Xóa khỏi lớp</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form className="form inline-form" onSubmit={addStudent}>
            <input placeholder="Họ tên học sinh" value={newStu.full_name} onChange={(e) => setNewStu({ ...newStu, full_name: e.target.value })} required />
            <input type="number" min="1" max="100" step="1" placeholder="Tuổi" aria-label="Tuổi học sinh" value={newStu.age} onChange={(e) => setNewStu({ ...newStu, age: e.target.value })} required />
            <input placeholder="Tên phụ huynh" value={newStu.parent_name} onChange={(e) => setNewStu({ ...newStu, parent_name: e.target.value })} />
            <input placeholder="Điện thoại" value={newStu.parent_phone} onChange={(e) => setNewStu({ ...newStu, parent_phone: e.target.value })} />
            <button className="btn" type="submit">Thêm học sinh</button>
          </form>
        </>
      )}
    </div>
  );
}
