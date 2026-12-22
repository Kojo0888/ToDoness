import { useLiveQuery } from 'dexie-react-hooks';
import { PLAN_NAME_MAX } from '@todoness/shared';
import { getActivities, getPlans } from '../../data/queries';
import { db, repo } from '../../app/container';
import { dropScope } from '../../lib/dropOrder';
import { t } from '../../app/strings';
import { InfoTip } from '../common/InfoTip';
import { ManageItems, type ManageText } from '../common/ManageItems';

export const MANAGE_PLANS_PATH = '/plans/manage';

const TEXT: ManageText = {
  title: t.managePlans.title,
  back: t.managePlans.back,
  empty: t.managePlans.empty,
  renameLabel: t.plan.nameLabel,
  deleteItem: t.plan.deletePlan,
  deleteTitle: t.plan.deletePlanTitle,
  deleteText: t.plan.deletePlanText,
  drag: t.managePlans.drag,
  reorderFailed: t.managePlans.reorderFailed,
};

/** Rename, reorder and delete plans, like Manage lists (docs/plan/PRD.md FR-121). */
export function ManagePlans() {
  const plans = useLiveQuery(() => getPlans(db), [], []);
  const publicOf = new Map(plans.map((p) => [p.id, p.isPublic]));
  return (
    <ManageItems
      items={plans}
      scope={dropScope.plans}
      backHref="/plans"
      nameMax={PLAN_NAME_MAX}
      text={TEXT}
      rename={repo.renamePlan}
      reorder={repo.reorderPlan}
      remove={repo.deletePlan}
      countOf={async (id) => (await getActivities(db, id)).length}
      extra={(item) => (
        <label className="switch manage-public">
          <input
            type="checkbox"
            role="switch"
            aria-label={t.plan.publicOf(item.name)}
            checked={publicOf.get(item.id) ?? false}
            onChange={(e) => void repo.setPlanPublic(item.id, e.target.checked)}
          />
          {t.plan.publicSwitch}
          <InfoTip text={t.plan.publicInfo} label={t.common.moreInfo(t.plan.publicSwitch)} />
        </label>
      )}
    />
  );
}
