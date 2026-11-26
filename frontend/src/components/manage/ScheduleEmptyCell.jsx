import { DAY_NAMES } from '../../utils/constants.js';

export function ScheduleEmptyCell({ dayOfWeek, hour, onAdd, readOnly = false }) {
  const hourLabel = `${String(hour).padStart(2, '0')}:00`;

  // View only
  if (readOnly) {
    return <div className="h-12 w-full rounded-md border border-dashed border-line" aria-hidden="true" />;
  }

  // Editable
  return (
    <button
      type="button"
      onClick={() => onAdd(dayOfWeek, hour)}
      className="h-12 w-full rounded-md border border-dashed border-line text-xs text-ink-muted hover:border-brand-secondary hover:text-brand-secondary"
      aria-label={`Add class on ${DAY_NAMES[dayOfWeek]} at ${hourLabel}`}
    >
      +
    </button>
  );
}
