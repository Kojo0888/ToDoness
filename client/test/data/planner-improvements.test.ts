/** Planner improvements in the local database (docs/planner-improvements). */
import { describe, expect, it } from 'vitest';
import { addDays, localDay, planTree } from '@todoness/shared';
import { getActivities } from '../../src/data/queries';
import { expectValidOutbox, fakeNow, T0, testRepo } from '../helpers/db';

const TODAY = localDay(T0);
const day = (offset: number) => addDays(TODAY, offset);

async function setup() {
  const now = fakeNow();
  const t = testRepo({ now });
  const plan = await t.repo.createPlan('Launch');
  const acts = async () => getActivities(t.db, plan.id);
  const rows = async () => {
    const all = await acts();
    const tree = planTree(all);
    const name = (id: string) => all.find((a) => a.id === id)!.name;
    const out: string[] = [];
    const walk = (id: string) => {
      const p = tree.parent.get(id);
      out.push(p ? `${name(id)}<${name(p)}` : name(id));
      for (const k of tree.children.get(id) ?? []) walk(k);
    };
    for (const a of all) if (!tree.parent.has(a.id)) walk(a.id);
    return out;
  };
  const add = async (name: string, afterId?: string) => {
    now.advance(10);
    return t.repo.createActivity(plan.id, name, afterId);
  };
  const byName = async (name: string) => (await acts()).find((a) => a.name === name)!;
  return { ...t, plan, acts, rows, add, byName };
}

describe('a new activity under the selected one (FR-262)', () => {
  it('goes directly below it and starts when it ends', async () => {
    const s = await setup();
    const a = await s.add('A'); // today .. +2
    await s.add('B'); // +3 .. +5
    const c = await s.add('C', a.id);
    expect(await s.rows()).toEqual(['A', 'C', 'B']);
    expect(c.start).toBe(day(3));
    await s.add('D', c.id);
    expect(await s.rows()).toEqual(['A', 'C', 'D', 'B']);
    await expectValidOutbox(s.db);
  });

  it('stays in the section of the selected one, which grows', async () => {
    const s = await setup();
    const top = await s.add('Top');
    const a = await s.add('A');
    await s.repo.moveToGroup(a.id, top.id);
    await s.add('Z');
    await s.add('B', a.id);
    expect(await s.rows()).toEqual(['Top', 'A<Top', 'B<Top', 'Z']);
    expect(await s.byName('Top')).toMatchObject({ start: day(3), days: 6 });
  });

  it('after a section goes below the whole section', async () => {
    const s = await setup();
    const top = await s.add('Top');
    const a = await s.add('A');
    await s.add('Z');
    await s.repo.moveToGroup(a.id, top.id);
    await s.add('B', top.id);
    expect(await s.rows()).toEqual(['Top', 'A<Top', 'B', 'Z']);
  });

  it('goes to the bottom with nothing selected, or a selection that is gone', async () => {
    const s = await setup();
    const a = await s.add('A');
    await s.add('B');
    await s.repo.deleteActivity(a.id);
    await s.add('C', a.id);
    expect(await s.rows()).toEqual(['B', 'C']);
  });
});

describe('dropping one activity on another (FR-267, FR-268)', () => {
  it('makes the target a section; nothing new is created or renamed', async () => {
    const s = await setup();
    const a = await s.add('Pages');
    const b = await s.add('Forms');
    await s.repo.moveToGroup(b.id, a.id);
    expect(await s.rows()).toEqual(['Pages', 'Forms<Pages']);
    expect(await s.acts()).toHaveLength(2);
    expect(await s.byName('Pages')).toMatchObject({ start: b.start, days: b.days });
    await expectValidOutbox(s.db);
  });

  it('keeps the section as an activity when its last activity leaves', async () => {
    const s = await setup();
    const a = await s.add('Pages');
    const b = await s.add('Forms');
    await s.repo.moveToGroup(b.id, a.id);
    await s.repo.moveToGroup(b.id, null);
    expect(await s.rows()).toEqual(['Pages', 'Forms']);
    await s.repo.moveToGroup(b.id, a.id);
    await s.repo.deleteActivity(b.id);
    expect(await s.rows()).toEqual(['Pages']);
  });

  it('refuses itself and a loop', async () => {
    const s = await setup();
    const a = await s.add('A');
    const b = await s.add('B');
    await s.repo.moveToGroup(b.id, a.id);
    await expect(s.repo.moveToGroup(a.id, a.id)).rejects.toMatchObject({ code: 'loop' });
    await expect(s.repo.moveToGroup(a.id, b.id)).rejects.toMatchObject({ code: 'loop' });
  });
});

describe('public plans (FR-265)', () => {
  it('is off for a new plan and can be switched', async () => {
    const s = await setup();
    expect(s.plan.isPublic).toBe(false);
    expect((await s.repo.setPlanPublic(s.plan.id, true)).isPublic).toBe(true);
    await expectValidOutbox(s.db);
  });
});
