import { useEffect, useState } from 'react';
import { PlusCircle, Save, X } from 'lucide-react';
import { getTodayDateString } from '../utils/date.js';
import { READING_SLOTS, validateReadingForm } from '../utils/validation.js';

export function ReadingForm({
  onSubmit,
  editingReading = null,
  onCancelEdit,
  existingReadings = [],
  today = getTodayDateString(),
}) {
  const [date, setDate] = useState(editingReading?.date || today);
  const [slot, setSlot] = useState(editingReading?.slot || READING_SLOTS[0]);
  const [value, setValue] = useState(
    editingReading?.value !== undefined ? String(editingReading.value) : ''
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(today);
      setSlot(READING_SLOTS[0]);
      setValue('');
      setError('');
    }
  }, [editingReading, today]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateReadingForm(
      { date, slot, value },
      {
        existingReadings,
        editingId: editingReading?.id ?? null,
        today,
      }
    );

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          date,
          slot,
          value: Number(String(value).trim()),
        },
        editingReading?.id ?? null
      );
      if (!editingReading) {
        setValue('');
      }
    } catch (err) {
      setError(err.message || 'Could not save reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card" aria-labelledby="reading-form-title">
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 id="reading-form-title" className="section-title">
            {editingReading ? 'Edit Reading' : 'Log Glucose Reading'}
          </h2>
          <p className="section-subtitle">
            Up to 4 readings per day (40 – 600 mg/dl)
          </p>
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            className="input"
            max={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            className="input"
            value={slot}
            onChange={(e) => {
              setSlot(e.target.value);
              if (error) setError('');
            }}
          >
            {READING_SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="reading-value">Glucose value (mg/dl)</label>
          <input
            id="reading-value"
            type="text"
            inputMode="numeric"
            className="input"
            placeholder="e.g. 115"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={submitting}
          >
            {editingReading ? <Save size={16} /> : <PlusCircle size={16} />}
            {submitting
              ? 'Saving...'
              : editingReading
                ? 'Update reading'
                : 'Add reading'}
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
