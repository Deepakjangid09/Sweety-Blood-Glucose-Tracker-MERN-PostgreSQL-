import { AppError } from '../utils/errors.js';
import { isValidDateString } from '../utils/dateUtils.js';
import {
  MAX_READINGS_PER_DAY,
  SLOT_ORDER,
  formatDuplicateSlotError,
  validateReadingInput,
} from '../utils/validation.js';

export function formatReadingDate(value) {
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

export function mapReadingRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: formatReadingDate(row.reading_date),
    slot: row.slot,
    value: Number(row.value),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sortReadingsByDateDescAndSlot(readings) {
  return [...readings].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99);
  });
}

export async function listReadings(db, userId, { page = 1, limit = 20, date } = {}) {
  const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const offset = (parsedPage - 1) * parsedLimit;

  const params = [userId];
  let whereClause = 'WHERE user_id = $1';

  if (date) {
    if (!isValidDateString(date)) {
      throw new AppError('Invalid date filter. Use YYYY-MM-DD.', 400);
    }
    params.push(date);
    whereClause += ` AND reading_date = $${params.length}`;
  }

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM readings ${whereClause}`,
    params
  );
  const total = Number(countResult.rows[0]?.total ?? 0);

  const listResult = await db.query(
    `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
     FROM readings
     ${whereClause}
     ORDER BY reading_date DESC,
       CASE slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
         ELSE 5
       END ASC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, parsedLimit, offset]
  );

  return {
    readings: listResult.rows.map(mapReadingRow),
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: total === 0 ? 1 : Math.ceil(total / parsedLimit),
    },
  };
}

async function ensureDaySlotConstraints(db, userId, readingDate, slot, excludeReadingId = null) {
  const params = [userId, readingDate];
  let query = `SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2`;
  if (excludeReadingId !== null) {
    params.push(excludeReadingId);
    query += ` AND id <> $3`;
  }

  const existing = await db.query(query, params);

  if (existing.rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError('You can add only 4 readings per day.', 400, {
      field: 'date',
    });
  }

  if (existing.rows.some((row) => row.slot === slot)) {
    throw new AppError(formatDuplicateSlotError(slot), 409, {
      field: 'slot',
    });
  }
}

export async function createReading(db, userId, payload, todayStr) {
  const validation = validateReadingInput(payload, todayStr);
  if (!validation.valid) {
    throw new AppError(validation.error, 400, { field: validation.field });
  }

  const { readingDate, slot, value } = validation.sanitized;

  await ensureDaySlotConstraints(db, userId, readingDate, slot);

  const result = await db.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
    [userId, readingDate, slot, value]
  );

  return mapReadingRow(result.rows[0]);
}

export async function updateReading(db, userId, readingId, payload, todayStr) {
  const numericId = Number.parseInt(readingId, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError('Invalid reading ID.', 400);
  }

  const existingResult = await db.query(
    'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
    [numericId, userId]
  );
  if (existingResult.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  const validation = validateReadingInput(payload, todayStr);
  if (!validation.valid) {
    throw new AppError(validation.error, 400, { field: validation.field });
  }

  const { readingDate, slot, value } = validation.sanitized;

  await ensureDaySlotConstraints(db, userId, readingDate, slot, numericId);

  const result = await db.query(
    `UPDATE readings
     SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
    [readingDate, slot, value, numericId, userId]
  );

  return mapReadingRow(result.rows[0]);
}

export async function deleteReading(db, userId, readingId) {
  const numericId = Number.parseInt(readingId, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError('Invalid reading ID.', 400);
  }

  const result = await db.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
    [numericId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return { deleted: true, id: numericId };
}
