import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingForm } from './ReadingForm.jsx';

describe('ReadingForm', () => {
  const today = '2026-10-15';

  it('shows error when glucose value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} today={today} />);

    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a glucose value.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when value is outside 40–600 or not a whole number', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} today={today} />);
    const input = screen.getByLabelText(/glucose value/i);

    await user.type(input, '35');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );

    await user.clear(input);
    await user.type(input, '650');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );

    await user.clear(input);
    await user.type(input, '125.5');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when date is in the future', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} today={today} />);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2026-10-16');
    await user.type(screen.getByLabelText(/glucose value/i), '120');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Date cannot be in the future.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error for duplicate slot on the same date', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const existingReadings = [
      { id: 1, date: '2026-10-15', slot: 'After lunch', value: 145 },
    ];

    render(
      <ReadingForm
        onSubmit={onSubmit}
        existingReadings={existingReadings}
        today={today}
      />
    );

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '150');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when 4 readings already exist for that date', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const existingReadings = [
      { id: 1, date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
      { id: 2, date: '2026-10-15', slot: 'After breakfast', value: 132 },
      { id: 3, date: '2026-10-15', slot: 'After lunch', value: 148 },
      { id: 4, date: '2026-10-15', slot: 'After dinner', value: 136 },
    ];

    render(
      <ReadingForm
        onSubmit={onSubmit}
        existingReadings={existingReadings}
        today={today}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '120');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You can add only 4 readings per day.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading and clears value field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<ReadingForm onSubmit={onSubmit} today={today} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After breakfast');
    const valueInput = screen.getByLabelText(/glucose value/i);
    await user.type(valueInput, '128');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      {
        date: '2026-10-15',
        slot: 'After breakfast',
        value: 128,
      },
      null
    );
    expect(valueInput).toHaveValue('');
  });
});
