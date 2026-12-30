/** Planner improvements in the real app (docs/planner-improvements). */
import type { Browser, Locator, Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  launch,
  newDevice,
  newPage,
  signUp,
  startApp,
  uniqueEmail,
  waitSaved,
  type App,
} from './harness';

let app: App;
let browser: Browser;

beforeAll(async () => {
  app = await startApp();
  browser = await launch();
  // The first account is the admin; keep it out of the way.
  await signUp(await newPage(await newDevice(browser, app)), uniqueEmail('admin'));
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await app?.stop();
});

const block = (page: Page, name: string) => page.locator(`.plan-block[aria-label^="${name}, "]`);
const rowNames = (page: Page) =>
  page
    .locator('.plan-details-btn')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!.replace('Details of ', '')));

async function openPlanModule(page: Page) {
  await page.getByRole('group', { name: 'Modules' }).getByRole('link', { name: 'Plan' }).click();
  await page.waitForURL(/\/plans?(\/|$)/);
}

async function withPlan(name: string, viewport?: { width: number; height: number }, extra = {}) {
  const context = await newDevice(browser, app, viewport, extra);
  const page = await newPage(context);
  const email = uniqueEmail(name);
  await signUp(page, email);
  await openPlanModule(page);
  const input = page.getByRole('main').getByLabel('Name of your first plan');
  await input.fill('Launch');
  await input.press('Enter');
  await page.getByRole('heading', { level: 2, name: 'Launch' }).waitFor();
  return { page, email };
}

async function addActivity(page: Page, name: string) {
  const input = page.getByLabel('Add an activity');
  await input.fill(name);
  await input.press('Enter');
  await block(page, name).waitFor();
}

async function dragOnto(page: Page, from: Locator, onto: Locator) {
  const a = (await from.boundingBox())!;
  const b = (await onto.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
}

describe('planner improvements', () => {
  it('adds under the selected activity (FR-262)', async () => {
    const { page } = await withPlan('below');
    await addActivity(page, 'Alpha');
    await addActivity(page, 'Omega');
    await block(page, 'Alpha').click();
    await addActivity(page, 'Beta');
    await addActivity(page, 'Gamma');
    await expect.poll(() => rowNames(page)).toEqual(['Alpha', 'Beta', 'Gamma', 'Omega']);
  });

  it('dropping one activity on another puts it inside, keeping the names (FR-267)', async () => {
    const { page } = await withPlan('nest');
    await addActivity(page, 'Website');
    await addActivity(page, 'Forms');
    await dragOnto(page, block(page, 'Forms'), block(page, 'Website'));
    await page.locator('.plan-group-head[aria-label^="Website, group"]').waitFor();
    await expect.poll(() => rowNames(page)).toEqual(['Website', 'Forms']);
  });

  it('shows the whole title of a narrow section, open or collapsed (FR-271)', async () => {
    const { page } = await withPlan('titles');
    const title = 'Marketing website relaunch campaign';
    await addActivity(page, title);
    await addActivity(page, 'Forms'); // 3 days: far narrower than the title
    await dragOnto(page, block(page, 'Forms'), block(page, title));
    const head = page.locator(`.plan-group-head[aria-label^="${title}, group"]`);
    await head.waitFor();
    const name = (await head.locator('.plan-group-name').boundingBox())!;
    const box = (await page.locator('.plan-group-box').boundingBox())!;
    expect(name.x + name.width).toBeGreaterThan(box.x + box.width);
    await expect(head.evaluate((el) => getComputedStyle(el).overflow)).resolves.toBe('visible');

    await page
      .getByRole('button', { name: `Collapse ${title}` })
      .first()
      .click();
    const after = page.locator('.plan-after-name');
    await after.waitFor();
    await expect(after.textContent()).resolves.toBe(title);
    await expect(after.evaluate((el) => el.scrollWidth <= el.clientWidth)).resolves.toBe(true);
  });

  it('keeps both scroll bars on the screen and they scroll (FR-263)', async () => {
    const { page } = await withPlan('bars', { width: 900, height: 600 });
    for (let i = 1; i <= 12; i++) await addActivity(page, `Task ${i}`);
    const timeline = page.locator('.plan-timeline');
    for (const axis of ['x', 'y'] as const) {
      const bar = page.getByTestId(`scrollbar-${axis}`);
      await bar.scrollIntoViewIfNeeded();
      const box = (await bar.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(600);
      const before = await timeline.evaluate(
        (el, a) => (a === 'x' ? el.scrollLeft : el.scrollTop),
        axis,
      );
      // A press near the far end of the track scrolls there.
      await page.mouse.click(
        axis === 'x' ? box.x + box.width - 4 : box.x + box.width / 2,
        axis === 'y' ? box.y + box.height - 4 : box.y + box.height / 2,
      );
      await expect
        .poll(() => timeline.evaluate((el, a) => (a === 'x' ? el.scrollLeft : el.scrollTop), axis))
        .toBeGreaterThan(before);
    }
  });

  it.each([
    ['upright', { width: 390, height: 780 }],
    ['horizontal', { width: 844, height: 390 }],
  ])('has the horizontal scroll bar in view on a phone held %s (FR-263)', async (name, size) => {
    const { page } = await withPlan(name, size, { hasTouch: true, isMobile: true });
    for (let i = 1; i <= 8; i++) await addActivity(page, `Task ${i}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    const tabbar = await page.locator('.tabbar').boundingBox(); // null when not shown
    await expect
      .poll(async () => {
        const bar = (await page.getByTestId('scrollbar-x').boundingBox())!;
        return bar.y + bar.height;
      })
      .toBeLessThanOrEqual(tabbar ? tabbar.y : size.height);
  });

  it('hides and shows the left menu on a phone held horizontally (FR-264)', async () => {
    const { page } = await withPlan('landscape', { width: 844, height: 390 }, { hasTouch: true });
    const sidebar = page.locator('.sidebar');
    const content = page.locator('main.content');
    const wide = (await content.boundingBox())!.width;
    // The plans in the menu get their full height, though the screen is low.
    const plan = sidebar.getByRole('link', { name: /^Launch/ });
    const room = (await sidebar.locator('.nav-scroll').boundingBox())!.height;
    expect(room).toBeGreaterThan((await plan.boundingBox())!.height);
    await page.getByRole('button', { name: 'Hide menu' }).click();
    await sidebar.waitFor({ state: 'hidden' });
    expect((await content.boundingBox())!.width).toBeGreaterThan(wide + 200);
    await page.reload();
    await page.getByRole('button', { name: 'Show menu' }).click();
    await sidebar.waitFor({ state: 'visible' });
    // Not offered on a computer screen.
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.getByRole('button', { name: 'Hide menu' }).waitFor({ state: 'hidden' });
  });

  it('shows a public plan to others, read-only (FR-265, FR-266)', async () => {
    const owner = await withPlan('owner');
    await addActivity(owner.page, 'Secret sauce');
    await owner.page.getByRole('link', { name: 'Manage plans' }).click();
    const publicSwitch = owner.page.getByRole('switch', { name: 'Public: Launch' });
    await publicSwitch.click();
    await expect.poll(() => publicSwitch.isChecked()).toBe(true);
    await waitSaved(owner.page);

    const other = await newPage(await newDevice(browser, app));
    await signUp(other, uniqueEmail('viewer'));
    await openPlanModule(other);
    await other.getByRole('link', { name: 'Public plans' }).click();
    await other.getByRole('button', { name: `Launch · ${owner.email}` }).waitFor();
    await block(other, 'Secret sauce').waitFor();
    expect(await other.locator('.plan-handle').count()).toBe(0);
    expect(await other.locator('.plan-details-btn').count()).toBe(0);
  });

  it('marks your public items with a globe, and only those (FR-272)', async () => {
    const { page } = await withPlan('globe');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const module = (name: string) =>
      page.getByRole('group', { name: 'Modules' }).getByRole('link', { name }).click();
    const canView = 'Public: others can view';
    const canEdit = 'Public: others can edit';

    // Plan: in the sidebar and beside its title.
    expect(await page.locator('.public-mark').count()).toBe(0);
    await page.getByRole('link', { name: 'Manage plans' }).click();
    await page.getByRole('switch', { name: 'Public: Launch' }).click();
    const plan = nav.getByRole('link', { name: /^Launch/ });
    await plan.getByRole('img', { name: canView }).waitFor();
    await plan.click();
    await page.getByRole('heading', { level: 2 }).getByRole('img', { name: canView }).waitFor();

    // Task list: the mark comes and goes with the switch.
    await module('Tasks');
    const list = page.getByRole('switch', { name: 'Public list' });
    await list.click();
    const inbox = nav.getByRole('link', { name: /^Inbox/ });
    await inbox.getByRole('img', { name: canEdit }).waitFor();
    await list.click();
    await inbox.getByRole('img').waitFor({ state: 'detached' });

    // Notes: on the card.
    await module('Notes');
    for (const text of ['Mine', 'Shared']) {
      await page.getByLabel('New note', { exact: true }).fill(text);
      await page.getByRole('button', { name: 'Add note', exact: true }).click();
      await page.locator('.note').filter({ hasText: text }).waitFor();
    }
    await page.locator('.note a[aria-label^="Open details"]').first().click();
    await page.getByRole('switch', { name: 'Public' }).click();
    await page.goBack();
    await page.locator('.note.is-public').getByRole('img', { name: canEdit }).waitFor();
    expect(await page.locator('.note .public-mark').count()).toBe(1);

    // Calendar: in the sidebar.
    await module('Calendar');
    await page.getByRole('link', { name: 'Manage calendars' }).click();
    await page.getByRole('switch', { name: 'Public: My calendar' }).click();
    await nav.locator('.cal-toggle').getByRole('img', { name: canView }).waitFor();
  });

  it('adds a file to an activity (FR-269)', async () => {
    const { page } = await withPlan('files');
    await addActivity(page, 'Pages');
    await waitSaved(page);
    await page.getByRole('link', { name: 'Details of Pages' }).click();
    await page.getByTestId('attachment-input').setInputFiles({
      name: 'brief.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello'),
    });
    await page.getByRole('link', { name: 'brief.txt' }).waitFor();
  });
});
