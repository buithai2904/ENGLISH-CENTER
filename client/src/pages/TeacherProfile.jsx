import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY_PROFILE = { full_name: '', age: '', qualification: '', phone: '', photo_data: '', clear_photo: false };
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function TeacherProfile() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState({ msg: '', error: false });

  useEffect(() => {
    api('/teacher/profile')
      .then((data) => setProfile({
        ...EMPTY_PROFILE,
        ...data,
        age: data.age == null ? '' : String(data.age),
      }))
      .catch((err) => setState({ msg: err.message, error: true }))
      .finally(() => setLoading(false));
  }, []);

  function setField(key) {
    return (event) => setProfile((current) => ({ ...current, [key]: event.target.value }));
  }

  function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setState({ msg: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.', error: true });
      event.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setState({ msg: 'Ảnh phải nhỏ hơn hoặc bằng 2 MB.', error: true });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setState({ msg: 'Không đọc được tệp ảnh.', error: true });
        return;
      }
      setProfile((current) => ({ ...current, photo_data: reader.result, clear_photo: false }));
      setState({ msg: '', error: false });
    };
    reader.onerror = () => setState({ msg: 'Không đọc được tệp ảnh.', error: true });
    reader.readAsDataURL(file);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setState({ msg: '', error: false });
    try {
      await api('/teacher/profile', { method: 'PUT', body: profile });
      setProfile((current) => ({ ...current, clear_photo: false }));
      setState({ msg: 'Đã lưu thông tin cá nhân.', error: false });
    } catch (err) {
      setState({ msg: err.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="container section">Đang tải hồ sơ...</div>;

  return (
    <div className="container section narrow">
      <h1>Hồ sơ cá nhân</h1>
      <p className="muted">Thông tin này được lưu trong hồ sơ tài khoản giáo viên.</p>
      {state.msg && <p className={`notice ${state.error ? 'error' : 'ok'}`} role="status">{state.msg}</p>}
      <form className="form panel" onSubmit={save}>
        <label>Họ và tên
          <input value={profile.full_name} onChange={setField('full_name')} maxLength="100" required />
        </label>
        <div className="two-col">
          <label>Tuổi
            <input type="number" min="18" max="100" value={profile.age} onChange={setField('age')} required />
          </label>
          <label>Số điện thoại
            <input type="tel" value={profile.phone} onChange={setField('phone')} maxLength="30" autoComplete="tel" required />
          </label>
        </div>
        <label>Trình độ
          <input value={profile.qualification} onChange={setField('qualification')} maxLength="255" required />
        </label>
        <label>Ảnh đại diện (JPEG, PNG hoặc WebP; tối đa 2 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} />
        </label>
        {profile.photo_data && !profile.clear_photo
          ? <img className="profile-photo-preview" src={profile.photo_data} alt="Ảnh đại diện giáo viên" />
          : <p className="muted">Chưa có ảnh đại diện.</p>}
        {profile.photo_data && !profile.clear_photo && (
          <button
            className="link-btn danger"
            type="button"
            onClick={() => setProfile((current) => ({ ...current, photo_data: '', clear_photo: true }))}
          >
            Xóa ảnh hiện tại
          </button>
        )}
        <button className="btn" type="submit" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
        </button>
      </form>
    </div>
  );
}
