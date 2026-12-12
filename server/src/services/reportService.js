import { AppError } from '../utils/errors.js';
import {
  getLocalTodayString,
  getMonthToDateRange,
  getPreviousMonthRange,
  isValidDateString,
} from '../utils/dateUtils.js';
import { SLOT_ORDER } from '../utils/validation.js';
import { mapReadingRow } from './readingService.js';

function computeStats(readings) {
  if (readings.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = -Infinity;
  let lowest = Infinity;
  let sum = 0;

  for (const reading of readings) {
    const val = Number(reading.value);
    if (val > highest) highest = val;
    if (val < lowest) lowest = val;
    sum += val;
  }

  return {
    count: readings.length,
    highest,
    lowest,
    average: Number((sum / readings.length).toFixed(1)),
  };
}

async function fetchReadingsInRange(db, userId, startDate, endDate) {
  const result = await db.query(
    `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
     FROM readings
     WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );

  return result.rows.map(mapReadingRow).sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    return (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99);
  });
}

export async function getReports(db, userId, selectedDate = getLocalTodayString()) {
  if (!isValidDateString(selectedDate)) {
    throw new AppError('Invalid date parameter. Use YYYY-MM-DD.', 400);
  }

  const mtdRange = getMonthToDateRange(selectedDate);
  const prevMonthRange = getPreviousMonthRange(selectedDate);

  const [dailyReadings, mtdReadings, prevMonthReadings] = await Promise.all([
    fetchReadingsInRange(db, userId, selectedDate, selectedDate),
    fetchReadingsInRange(db, userId, mtdRange.start, mtdRange.end),
    fetchReadingsInRange(db, userId, prevMonthRange.start, prevMonthRange.end),
  ]);

  return {
    selectedDate,
    daily: {
      startDate: selectedDate,
      endDate: selectedDate,
      ...computeStats(dailyReadings),
      readings: dailyReadings,
    },
    monthToDate: {
      startDate: mtdRange.start,
      endDate: mtdRange.end,
      ...computeStats(mtdReadings),
      readings: mtdReadings,
    },
    monthly: {
      startDate: prevMonthRange.start,
      endDate: prevMonthRange.end,
      ...computeStats(prevMonthReadings),
    },
  };
}
