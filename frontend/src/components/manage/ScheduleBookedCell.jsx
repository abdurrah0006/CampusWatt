import { DAY_NAMES } from '../../utils/constants.js';
import { formatHourRange } from '../../utils/formatters.js';

const CELL_CLASS = 'h-12 w-full overflow-hidden rounded-md bg-energy-info-soft px-1 text-left text-[11px] font-semibold leading-tight text-energy-info-ink';

export function ScheduleBookedCell({ block, showLabel, onEdit, readOnly = false }) {
  const timeText = formatHourRange(block.startHour, block.endHour);
  const label = showLabel ? block.courseName : '';
  const title = `${block.courseName} · ${timeText}`;

  // View only
  if (readOnly) {
    return (
      <div className={`${CELL_CLASS} flex items-start pt-1`} title={title}>
        <span className="sr-only">{`${block.courseName}, ${DAY_NAMES[block.dayOfWeek]} ${timeText}`}</span>
        <span aria-hidden="true">{label}</span>
      </div>
    );
  }

  // Editable
  return (
    <button
      type="button"
      onClick={() => onEdit(block)}
      className={`${CELL_CLASS} hover:outline hover:outline-2 hover:outline-brand-secondary`}
      aria-label={`${block.courseName}, ${DAY_NAMES[block.dayOfWeek]} ${timeText}. Edit`}
      title={title}
    >
      {label}
    </button>
  );
}
