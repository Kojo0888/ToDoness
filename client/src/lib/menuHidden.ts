/**
 * Whether the left menu is hidden on a phone held horizontally (docs/planner-improvements
 * FR-264). A device setting, so it lives in `localStorage`.
 */
import type { KeyValueStore } from './modules';

const KEY = 'todoness.menu.hidden';

export function readMenuHidden(storage: KeyValueStore | undefined): boolean {
  try {
    return storage?.getItem(KEY) === '1';
  } catch {
    return false; // storage blocked
  }
}

export function saveMenuHidden(storage: KeyValueStore | undefined, hidden: boolean): void {
  try {
    storage?.setItem(KEY, hidden ? '1' : '0');
  } catch {
    /* storage may be blocked; the choice then lasts until reload */
  }
}
