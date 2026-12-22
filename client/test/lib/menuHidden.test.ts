import { describe, expect, it } from 'vitest';
import { readMenuHidden, saveMenuHidden } from '../../src/lib/menuHidden';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
  } as Storage;
}

describe('hidden left menu (FR-264)', () => {
  it('is shown by default and remembers the choice', () => {
    const storage = fakeStorage();
    expect(readMenuHidden(storage)).toBe(false);
    saveMenuHidden(storage, true);
    expect(readMenuHidden(storage)).toBe(true);
    saveMenuHidden(storage, false);
    expect(readMenuHidden(storage)).toBe(false);
  });

  it('copes without storage', () => {
    expect(readMenuHidden(undefined)).toBe(false);
    saveMenuHidden(undefined, true);
  });
});
