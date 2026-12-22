/**
 * The zoom of a plan's timeline: the width of one day in pixels (docs/planner-improvements
 * FR-270). A device setting, like the name position, so it lives in `localStorage`.
 */
import type { KeyValueStore } from './modules';
import { DAY_WIDTH, clampDayWidth } from './timeline';

const KEY = 'todoness.plan.zoom';
/** The Days / Weeks / Months / Years choice from before the slider, and its day widths. */
const OLD_KEY = 'todoness.plan.scale';
const OLD_WIDTHS: Record<string, number> = { day: DAY_WIDTH, week: 12, month: 4, year: 0.6 };

export function readZoom(storage: KeyValueStore | undefined): number {
  try {
    const width = Number(storage?.getItem(KEY) ?? NaN);
    if (width > 0) return clampDayWidth(width);
    return OLD_WIDTHS[storage?.getItem(OLD_KEY) ?? ''] ?? DAY_WIDTH;
  } catch {
    return DAY_WIDTH; // storage blocked
  }
}

export function saveZoom(storage: KeyValueStore | undefined, width: number): void {
  try {
    storage?.setItem(KEY, String(width));
  } catch {
    /* storage may be blocked; the choice then lasts until reload */
  }
}
