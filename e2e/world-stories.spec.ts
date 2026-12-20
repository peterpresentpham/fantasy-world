import { expect, test } from '@playwright/test';
import { canvasFingerprint, openApp, openTools, settledFingerprint, watchErrors } from './lib/game';

test('the hand-drawn style can be switched on and stays after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, { path: '/?seed=e2e-style' });
  const modern = await settledFingerprint(page);
  await openTools(page);
  await page.getByRole('button', { name: 'Hand-drawn map' }).click();
  await expect.poll(() => canvasFingerprint(page)).not.toBe(modern);
  await page.reload();
  await openTools(page);
  await expect(page.getByRole('button', { name: 'Hand-drawn map' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(errors).toEqual([]);
});

test('the timeline shows another map in the past and the real one in the present', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openApp(page, { path: '/?seed=e2e-history' });
  const present = await settledFingerprint(page);
  await openTools(page);
  await page.getByRole('button', { name: 'World history' }).click();
  const year = page.getByRole('slider', { name: 'Year' });
  await year.fill('300');
  await expect.poll(() => canvasFingerprint(page)).not.toBe(present);
  await year.fill('1000');
  await expect.poll(() => canvasFingerprint(page)).toBe(present);
  expect(errors).toEqual([]);
});

test('the daily challenge leaves the own world alone', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, { path: '/?seed=e2e-own-world' });
  const own = await settledFingerprint(page);
  await openTools(page);
  await page.getByRole('button', { name: 'Daily challenge' }).click();
  const panel = page.getByRole('region', { name: 'Daily challenge' });
  await expect(panel.getByText('Where is the capital of')).toBeVisible();
  await expect.poll(() => canvasFingerprint(page)).not.toBe(own);
  await panel.getByRole('button', { name: 'Cheapest route' }).click();
  await panel.getByRole('button', { name: 'Send the caravan' }).click();
  await expect(panel.getByRole('list', { name: 'Tries' })).toContainText('%');
  await panel.getByRole('button', { name: 'Leave the daily challenge' }).click();
  await expect.poll(() => canvasFingerprint(page)).toBe(own);
  expect(errors).toEqual([]);
});
