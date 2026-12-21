export const WEEKDAY_LABELS = [
  '',
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
  'Chủ nhật',
];

export const SCHEDULE_STATUS_OPTIONS = [
  ['not_taught', 'Chưa dạy'],
  ['postponed', 'Hoãn'],
  ['taught', 'Đã dạy'],
];

export const SCHEDULE_STATUS_LABELS = Object.fromEntries(SCHEDULE_STATUS_OPTIONS);

export function mondayOf(value) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export function shiftWeek(value, weeks) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + weeks * 7);
  return date.toISOString().slice(0, 10);
}

export function endOfWeek(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

export function formatScheduleDate(value) {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
