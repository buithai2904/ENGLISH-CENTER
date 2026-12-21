// Bọc handler async để lỗi được chuyển tới middleware xử lý lỗi
export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));
export const text = (s, max) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

// '2026-10' -> { start: '2026-10-01', end: '2026-11-01' } (end không bao gồm)
export function monthRange(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) return null;
  const [y, m] = month.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { start: `${month}-01`, end: `${ny}-${String(nm).padStart(2, '0')}-01` };
}
