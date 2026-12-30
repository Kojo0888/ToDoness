/** The app version on the Settings page. */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { launch, newDevice, newPage, signUp, startApp, uniqueEmail, type App } from './harness';
import type { Browser } from 'playwright';

const { version } = JSON.parse(
  readFileSync(new URL('../../client/package.json', import.meta.url), 'utf8'),
) as { version: string };

let app: App;
let browser: Browser;

beforeAll(async () => {
  app = await startApp();
  browser = await launch();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await app?.stop();
});

describe('app version', () => {
  it('is shown at the bottom right of Settings, with the day it was built', async () => {
    const page = await newPage(await newDevice(browser, app));
    await signUp(page, uniqueEmail('version'));
    await page.getByRole('link', { name: 'Settings' }).click();
    const line = page.locator('.app-version');
    await expect(line.textContent()).resolves.toMatch(
      new RegExp(`^Version ${version.replaceAll('.', '\\.')} · built \\d{4}-\\d{2}-\\d{2}$`),
    );
    const text = (await line.boundingBox())!;
    const panel = (await page.locator('main.content > section.page').boundingBox())!;
    const logout = (await page.getByRole('button', { name: 'Log out' }).boundingBox())!;
    expect(text.y).toBeGreaterThanOrEqual(logout.y + logout.height);
    await expect(line.evaluate((el) => getComputedStyle(el).textAlign)).resolves.toBe('right');
    expect(Math.abs(text.x + text.width - (panel.x + panel.width))).toBeLessThan(2);
  });
});
