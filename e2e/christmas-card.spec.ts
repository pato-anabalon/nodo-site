import { expect, test, type Page } from '@playwright/test';

const cardPath = '/christmas/2026';

const greetings = [
  { client: 'altar-ministries', line: 'To our friends at Altar Ministries' },
  { client: 'innertech', line: 'To our friends at Innertech' },
  { client: 'life-painting', line: 'To our friends at Life Painting' },
  { client: 'old-brush', line: 'To our friends at Old Brush' },
  { client: 'liberty-security', line: 'To our friends at Liberty Security' },
  { client: 'plasterpro-solution', line: 'To our friends at PlasterPro Solution' },
  { client: 'pisnco', line: 'To our friends at PISnCO' },
  { client: 'heritage-plaster', line: 'To our friends at Heritage Plaster' },
  { client: undefined, line: 'To all our friends' },
  { client: 'not-a-client', line: 'To all our friends' }
];

const card = (page: Page) => page.getByTestId('christmas-card');

const readProgress = (page: Page) =>
  page
    .getByTestId('christmas-card-progress')
    .evaluate((element) => Number(getComputedStyle(element).getPropertyValue('--christmas-progress') || 0));

for (const { client, line } of greetings) {
  test(`card greets ${client ?? 'everyone'} without the site shell`, async ({ page }) => {
    await page.goto(client ? `${cardPath}?client=${client}` : cardPath);

    await expect(page.getByTestId('christmas-card-recipient')).toHaveText(line);
    await expect(page.getByTestId('christmas-card-transcript')).toContainText(line);
    await expect(page.getByTestId('site-header')).toHaveCount(0);
    await expect(page.getByTestId('site-footer')).toHaveCount(0);
    await expect(page.getByTestId('site-preloader')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
}

test('card autoplays and can be paused, skipped and replayed', async ({ page }) => {
  await page.goto(`${cardPath}?client=innertech`);
  await expect(card(page)).toHaveAttribute('data-card-status', 'playing');

  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect(card(page)).toHaveAttribute('data-card-status', 'paused');
  const pausedAt = await readProgress(page);
  await page.waitForTimeout(600);
  expect(await readProgress(page)).toBeCloseTo(pausedAt, 2);

  await page.getByRole('button', { name: 'Play animation' }).click();
  await expect(card(page)).toHaveAttribute('data-card-status', 'playing');

  await page.getByRole('button', { name: 'Skip to greeting' }).click();
  await expect(card(page)).toHaveAttribute('data-card-status', 'ended');
  await expect(card(page)).toHaveAttribute('data-scene', 'celebration');
  await expect(page.getByTestId('christmas-card-final-scene')).toBeVisible();
  await expect(page.getByTestId('christmas-card-recipient')).toBeVisible();

  await page.getByRole('button', { name: 'Replay from the beginning' }).click();
  await expect(card(page)).toHaveAttribute('data-card-status', 'playing');
  await expect(card(page)).toHaveAttribute('data-scene', 'connection');
});

test('space bar toggles playback', async ({ page }) => {
  await page.goto(cardPath);
  await expect(card(page)).toHaveAttribute('data-card-status', 'playing');

  await page.keyboard.press('Space');

  await expect(card(page)).toHaveAttribute('data-card-status', 'paused');
});

test('card respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${cardPath}?client=old-brush`);

  await expect(card(page)).toHaveAttribute('data-card-status', 'playing');
  await page.getByRole('button', { name: 'Skip to greeting' }).click();
  await expect(page.getByTestId('christmas-card-recipient')).toBeVisible();
});

test('campaign images are public', async ({ request }) => {
  const gif = await request.get('/campaigns/christmas-2026/nodo-christmas-2026.gif');
  const poster = await request.get('/campaigns/christmas-2026/nodo-christmas-2026-og.png');

  expect(gif.status()).toBe(200);
  expect(gif.headers()['content-type']).toBe('image/gif');
  expect(poster.status()).toBe(200);
});

test('card stays out of the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();

  expect(sitemap).not.toContain('/christmas');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('card still shows the greeting', async ({ page }) => {
    await page.goto(`${cardPath}?client=liberty-security`);

    await expect(page.getByTestId('christmas-card-recipient')).toBeVisible();
    await expect(page.getByTestId('christmas-card-recipient')).toHaveText('To our friends at Liberty Security');
  });
});
