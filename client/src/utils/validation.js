import { getTodayDateString } from './date.js';

export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export function formatDuplicateSlotError(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

export function validateReadingForm(
  { date, slot, value },
  { existingReadings = [], editingId = null, today = getTodayDateString() } = {}
) {
  if (!date) {
    return 'Please select a date.';
  }

  if (date > today) {
    return 'Date cannot be in the future.';
  }

  if (!slot || !READING_SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }

  const trimmedValue = value === undefined || value === null ? '' : String(value).trim();
  if (!trimmedValue) {
    return 'Please enter a glucose value.';
  }

  const numericValue = Number(trimmedValue);
  if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const sameDayOtherReadings = existingReadings.filter(
    (item) => item.date === date && item.id !== editingId
  );

  if (sameDayOtherReadings.length >= 4) {
    return 'You can add only 4 readings per day.';
  }

  if (sameDayOtherReadings.some((item) => item.slot === slot)) {
    return formatDuplicateSlotError(slot);
  }

  return null;
}

export function getGlucoseStatus(value) {
  if (value < 70) {
    return { label: 'Low', className: 'badge-low' };
  }
  if (value <= 140) {
    return { label: 'Normal', className: 'badge-ok' };
  }
  if (value <= 180) {
    return { label: 'Elevated', className: 'badge-warn' };
  }
  return { label: 'High', className: 'badge-low' };
}
