/** Public plans (docs/planner-improvements FR-265, FR-266). */
import { describe, expect, it } from 'vitest';
import { newId, publicPlansResponseSchema } from '@todoness/shared';
import { testApp } from './helpers/app';
import { hlcAt, op, registerDevice, type Device } from './helpers/sync';

async function setup() {
  const t = testApp();
  const ann = await registerDevice(t.app, 'ann@corp.test', 'aaaa');
  const bob = await registerDevice(t.app, 'bob@corp.test', 'bbbb');
  const plan = newId();
  const activity = newId();
  await ann.device.push([
    op('plan', 'create', plan, { name: 'Launch', orderKey: 'a0' }, hlcAt(1)),
    op(
      'activity',
      'create',
      activity,
      { planId: plan, name: 'Pages', start: '2026-11-17', days: 3, orderKey: 'a0' },
      hlcAt(2),
    ),
  ]);
  const read = async (d: Device) =>
    publicPlansResponseSchema.parse(await (await d.http.get('/api/public/plans')).json());
  return { t, ann, bob, plan, activity, read };
}

describe('public plans', () => {
  it('are private until switched on, then others can read them', async () => {
    const s = await setup();
    expect((await s.read(s.bob.device)).plans).toEqual([]);
    await s.ann.device.push([op('plan', 'update', s.plan, { isPublic: true }, hlcAt(3))]);
    const { plans } = await s.read(s.bob.device);
    expect(plans).toEqual([
      {
        id: s.plan,
        name: 'Launch',
        ownerEmail: 'ann@corp.test',
        activities: [
          {
            id: s.activity,
            name: 'Pages',
            start: '2026-11-17',
            days: 3,
            dependsOn: [],
            done: false,
            parentId: null,
            orderKey: 'a0',
          },
        ],
      },
    ]);
    // Not one's own, and not without a login.
    expect((await s.read(s.ann.device)).plans).toEqual([]);
    expect((await s.t.app.request('/api/public/plans')).status).toBe(401);
  });

  it('leaves out deleted activities and deleted plans', async () => {
    const s = await setup();
    await s.ann.device.push([
      op('plan', 'update', s.plan, { isPublic: true }, hlcAt(3)),
      op('activity', 'delete', s.activity, {}, hlcAt(4)),
    ]);
    expect((await s.read(s.bob.device)).plans[0]!.activities).toEqual([]);
    await s.ann.device.push([op('plan', 'delete', s.plan, {}, hlcAt(5))]);
    expect((await s.read(s.bob.device)).plans).toEqual([]);
  });

  it('cannot be changed by anybody else', async () => {
    const s = await setup();
    await s.ann.device.push([op('plan', 'update', s.plan, { isPublic: true }, hlcAt(3))]);
    const res = await s.bob.device.push([
      op('plan', 'update', s.plan, { name: 'Mine now' }, hlcAt(4)),
    ]);
    expect(res.rejected).toHaveLength(1);
  });

  it('syncs isPublic only to apps that ask for it', async () => {
    const s = await setup();
    await s.ann.device.push([op('plan', 'update', s.plan, { isPublic: true }, hlcAt(3))]);
    const pull = async (query: string) => {
      const res = await s.ann.device.http.get(`/api/sync/pull?since=0&limit=1000&${query}`);
      const body = (await res.json()) as {
        changes: { entity: string; patch: Record<string, unknown> }[];
      };
      return body.changes.filter((c) => c.entity === 'plan').map((c) => c.patch);
    };
    expect((await pull('plans=1&planFlags=public')).some((p) => p.isPublic === true)).toBe(true);
    expect((await pull('plans=1')).some((p) => 'isPublic' in p)).toBe(false);
  });
});
