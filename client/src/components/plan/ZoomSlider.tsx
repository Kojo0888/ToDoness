import { positionOf, scaleOf, widthAt } from '../../lib/timeline';
import { t } from '../../app/strings';

/** How wide a day is on the timeline (FR-270). Says which columns that gives. */
export function ZoomSlider({
  dayWidth,
  onChange,
}: {
  dayWidth: number;
  onChange: (dayWidth: number) => void;
}) {
  const unit = t.plan.scales[scaleOf(dayWidth)];
  return (
    <label className="plan-zoom">
      {t.plan.zoom}
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={positionOf(dayWidth)}
        aria-valuetext={unit}
        onChange={(e) => onChange(widthAt(Number(e.target.value)))}
      />
      {/* Fixed width, so the slider does not move under the thumb when the word changes. */}
      <span className="plan-zoom-unit" aria-hidden="true">
        {unit}
      </span>
    </label>
  );
}
