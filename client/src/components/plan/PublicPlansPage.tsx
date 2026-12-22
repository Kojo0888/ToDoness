import { useCallback, useEffect, useState } from 'react';
import {
  publicPlansResponseSchema,
  type Activity,
  type PublicPlansResponse,
} from '@todoness/shared';
import { SCALES, type Scale } from '../../lib/timeline';
import { t } from '../../app/strings';
import { AppBar } from '../common/icons';
import { Timeline } from './Timeline';

type PublicPlan = PublicPlansResponse['plans'][number];

/** Nothing can be changed here; the timeline never calls these. */
const nothing = () => {};
const refuse = async () => undefined;

const toActivities = (plan: PublicPlan): Activity[] =>
  plan.activities.map((a) => ({
    ...a,
    planId: plan.id,
    fieldHlc: {},
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  }));

/**
 * The public plans of other users (docs/planner-improvements FR-266): pick one and look at
 * its timeline. Read-only, read on demand, not synced (like public calendars).
 */
export function PublicPlansPage() {
  const [data, setData] = useState<PublicPlansResponse | null | undefined>(undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const [scale, setScale] = useState<Scale>('day');
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set<string>());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/public/plans');
        const body = res.ok ? publicPlansResponseSchema.safeParse(await res.json()) : undefined;
        if (alive && body?.success) setData(body.data);
        else if (alive && !res.ok) setData((old) => old ?? null);
      } catch {
        if (alive) setData((old) => old ?? null); // offline: keep what is shown
      }
    };
    void load();
    const timer = setInterval(() => void load(), 15_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const toggleGroup = useCallback((id: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const plan = data?.plans.find((p) => p.id === chosen) ?? data?.plans[0];

  return (
    <section className="plan-page" aria-label={t.plan.publicPlans}>
      <AppBar backHref="/plans" backLabel={t.plan.publicBack} title={t.plan.publicPlans} />
      {data === null && (
        <p className="error" role="alert">
          {t.plan.publicFailed}
        </p>
      )}
      {data && !plan && <p className="empty">{t.plan.publicEmpty}</p>}
      {data && plan && (
        <>
          <div className="plan-tools">
            <div className="chip-group" role="group" aria-label={t.plan.plans}>
              {data.plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip${p.id === plan.id ? ' is-selected' : ''}`}
                  aria-pressed={p.id === plan.id}
                  onClick={() => setChosen(p.id)}
                >
                  {t.plan.publicBy(p.name, p.ownerEmail)}
                </button>
              ))}
            </div>
            <div className="chip-group" role="group" aria-label={t.plan.scale}>
              {SCALES.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`chip${option === scale ? ' is-selected' : ''}`}
                  aria-pressed={option === scale}
                  onClick={() => setScale(option)}
                >
                  {t.plan.scales[option]}
                </button>
              ))}
            </div>
          </div>
          <Timeline
            key={plan.id}
            readOnly
            activities={toActivities(plan)}
            nameMode="column"
            scale={scale}
            hideDone={false}
            collapsed={collapsed}
            onToggleGroup={toggleGroup}
            planId={plan.id}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDelete={nothing}
            change={refuse}
          />
        </>
      )}
    </section>
  );
}
