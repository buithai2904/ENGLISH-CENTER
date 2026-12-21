// Mọi giao tiếp với server đi qua đây (app mobile dùng cùng các endpoint này)
export const getToken = () => localStorage.getItem('token');

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Không thể kết nối máy chủ. Hãy khởi động backend tại cổng 4000.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.error || (res.status >= 500
      ? 'Máy chủ gặp sự cố. Hãy kiểm tra backend và kết nối cơ sở dữ liệu.'
      : 'Có lỗi xảy ra, vui lòng thử lại');
    throw new Error(message);
  }
  return data;
}

export const formatMoney = (n) => Number(n).toLocaleString('vi-VN') + ' đ';
export const formatDate = (s) => new Date(s.replace(' ', 'T')).toLocaleDateString('vi-VN');
export const todayLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
