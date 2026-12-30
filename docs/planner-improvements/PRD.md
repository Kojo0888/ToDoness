# Planner improvements – PRD

## 1. Problem

In the Plan module a new activity always goes to the bottom, scroll bars are hidden or off
screen, a phone held sideways loses width to the left menu, a plan cannot be shown to others,
dropping one activity on another creates a third one with a merged name, and activities cannot
have files (tasks, notes and events already can).

## 2. Requirements

- **FR-262** With an activity selected, a new activity goes directly below it: same section,
  next row, starting the day after the selected one ends. It becomes the selected one, so
  several can be typed in order. With nothing selected it behaves as before (FR-124).
- **FR-263** The timeline fits in the screen and its horizontal and vertical scroll bars are
  always visible (also on phones, which hide native ones). The date header stays at the top.
- **FR-264** On a phone held horizontally (landscape, height ≤ 500 px) the left menu can be
  hidden and shown again. The choice is remembered on the device.
- **FR-265** A plan has a **Public** switch (Manage plans), off by default.
- **FR-266** Every logged-in user can view other users' public plans, read-only
  (Plan → Public plans): timeline, sections, dependencies, done. No attachments.
- **FR-267** Dropping activity A on activity B makes B a section holding A. No new activity is
  created and nothing is renamed. "Part of" on the details page does the same.
- **FR-268** A section that loses its last activity stays as a normal activity, with the
  dates it had. (Replaces FR-178: the section is now the user's own activity.)
- **FR-269** An activity's details page has attachments, with the limits, safety rules and
  owner-only access of notes and events (docs/attachments).
- **FR-270** A **Zoom** slider replaces the Days · Weeks · Months · Years chips of FR-157: a
  day is 0.6 to 72 px wide. The columns follow from the width: days from 18 px, weeks from
  6 px, months from 1.5 px, quarters below. The choice is kept on the device, starting from
  the scale chosen before.
- **FR-271** A section's title is shown whole: it runs past a narrow section box, and a
  collapsed section that is too short has its title after the block. (The **Column** name mode
  keeps its fixed column.)
- **FR-272** Your own public items carry a small globe, private ones nothing: task lists, plans
  and calendars in the sidebar, notes on their card, and a plan beside its title. Its tooltip
  and accessible name say whether others can view or edit. No other element is added.

## 3. Decisions

- "Public" means what it means elsewhere in the app: visible to logged-in users of this
  server, not to anonymous visitors. Plans are read-only for others, like calendars.
- A section's dates come from its activities (FR-175), so B's own days are replaced by A's.
  Undo takes it back.
- "Ungroup" is unchanged: it removes the section and keeps the activities in it.
- Notes and events already have attachments (FR-249); nothing changes there.
