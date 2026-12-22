# Planner improvements – implementation plan

## Data, server, sync

- `shared/`: `isPublic` on plans (schema, create/update patch, default `false`); public plans
  response in `api.ts`.
- Migrations `015_plan_public.sql`, `016_attachments_activities.sql` (rebuild as in 014).
- `routes/public.ts`: `GET /api/public/plans`. `routes/attachments.ts`: parent `activities`.
- `routes/sync.ts`: `isPublic` of a plan only with `planFlags=public` (older apps reject it).

## Client

- `data/db.ts`: new version (plans `isPublic`, pull again). `data/repo.ts`: `setPlanPublic`,
  `createActivity(planId, name, afterId)`, `moveToGroup` accepts any activity;
  `groupActivities` and the removal of emptied sections go.
- `Timeline`: read-only mode, always-visible scroll bars (`common/ScrollBars.tsx`).
- `PublicPlansPage`, route `/plans/public`, sidebar link; Public switch in `ManagePlans`.
- `Sidebar` / `Shell`: hide menu (`lib/menuHidden.ts`).
- `ActivityPage`: `AttachmentsSection`.

## Order

Docs, tests, server, client, e2e, CODEBASE_MAP.
