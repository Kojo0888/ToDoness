/** The timeline's zoom, a device setting (docs/planner-improvements FR-270). */
import { describe, expect, it } from 'vitest';
import { readZoom, saveZoom } from '../../src/lib/planZoom';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('timeline zoom', () => {
  it('is the width of the old Days scale the first time, or with nonsense or no storage', () => {
    expect(readZoom(memoryStorage())).toBe(36);
    expect(readZoom(memoryStorage({ 'todoness.plan.zoom': 'wide' }))).toBe(36);
    expect(readZoom(undefined)).toBe(36);
  });

  it('starts from the scale chosen before the slider', () => {
    expect(readZoom(memoryStorage({ 'todoness.plan.scale': 'week' }))).toBe(12);
    expect(readZoom(memoryStorage({ 'todoness.plan.scale': 'year' }))).toBe(0.6);
  });

  it('remembers the choice, within the slider’s range', () => {
    const s = memoryStorage({ 'todoness.plan.scale': 'week' });
    saveZoom(s, 7.5);
    expect(readZoom(s)).toBe(7.5);
    expect(readZoom(memoryStorage({ 'todoness.plan.zoom': '500' }))).toBe(72);
  });
});
