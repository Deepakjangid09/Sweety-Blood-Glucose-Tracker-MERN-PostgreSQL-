const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, '0');
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function getLocalTodayString(now = new Date()) {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

export function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-');
  return {
    start: `${year}-${month}-01`,
    end: dateStr,
  };
}

export function getPreviousMonthRange(dateStr) {
  const [yearNum, monthNum] = dateStr.split('-').map(Number);
  const prevYear = monthNum === 1 ? yearNum - 1 : yearNum;
  const prevMonth = monthNum === 1 ? 12 : monthNum - 1;
  // Day 0 of current month gives the last day of previous month
  const lastDay = new Date(Date.UTC(yearNum, monthNum - 1, 0)).getUTCDate();
  const mm = pad2(prevMonth);
  return {
    start: `${prevYear}-${mm}-01`,
    end: `${prevYear}-${mm}-${pad2(lastDay)}`,
  };
}

export function shiftDateString(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
