import { getLocalTodayString, isValidDateString } from './dateUtils.js';

export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const SLOT_ORDER = Object.fromEntries(
  READING_SLOTS.map((slot, index) => [slot, index])
);

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

export function formatDuplicateSlotError(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

export function validateRegisterInput({ name, email, password }) {
  const errors = {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!trimmedName) {
    errors.name = 'Name is required.';
  } else if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.name = 'Name must be between 2 and 100 characters.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: trimmedName,
      email: trimmedEmail,
      password,
    },
  };
}

export function validateLoginInput({ email, password }) {
  const errors = {};
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  }
  if (typeof password !== 'string' || !password) {
    errors.password = 'Password is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      email: trimmedEmail,
      password,
    },
  };
}

export function validateReadingInput(
  { date, reading_date, slot, value },
  todayStr = getLocalTodayString()
) {
  const rawDate = date ?? reading_date;

  if (!rawDate || !isValidDateString(rawDate)) {
    return {
      valid: false,
      error: 'Please select a valid date (YYYY-MM-DD).',
      field: 'date',
    };
  }

  if (rawDate > todayStr) {
    return {
      valid: false,
      error: 'Date cannot be in the future.',
      field: 'date',
    };
  }

  if (!slot || !READING_SLOTS.includes(slot)) {
    return {
      valid: false,
      error: 'Please select a valid time slot.',
      field: 'slot',
    };
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    return {
      valid: false,
      error: 'Please enter a glucose value.',
      field: 'value',
    };
  }

  const numericValue = Number(value);
  if (
    !Number.isInteger(numericValue) ||
    numericValue < MIN_GLUCOSE_VALUE ||
    numericValue > MAX_GLUCOSE_VALUE
  ) {
    return {
      valid: false,
      error: 'Value must be between 40 and 600 mg/dl.',
      field: 'value',
    };
  }

  return {
    valid: true,
    sanitized: {
      readingDate: rawDate,
      slot,
      value: numericValue,
    },
  };
}
