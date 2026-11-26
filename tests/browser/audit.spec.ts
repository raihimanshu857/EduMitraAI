import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { test } from './fixtures.js';
declare global {
  interface Window {
    eduAudit?: { lcp: number; cls: number };
  }
}
test('public accessibility, keyboard navigation and local catalog latency', async ({
  page,
  stack,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['/', '/login', '/register', '/explore', '/contact']) {
    await page.goto(stack.url + route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      result.violations.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })),
      route,
    ).toEqual([]);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  }
  const samples: number[] = [];
  for (let batch = 0; batch < 5; batch++) {
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const start = performance.now();
        const res = await page.request.get(stack.url + '/api/v1/courses');
        expect(res.ok()).toBe(true);
        samples.push(performance.now() - start);
      }),
    );
  }
  samples.sort((a, b) => a - b);
  console.log('Local catalog latency ms, 20 requests, concurrency 4', {
    median: samples[9],
    p95: samples[18],
  });
});
test('landing paint and rendering fallback on a desktop viewport', async ({ page, stack }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const audit = { lcp: 0, cls: 0 };
    window.eduAudit = audit;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) audit.lcp = entry.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & {
        hadRecentInput: boolean;
        value: number;
      })[])
        if (!e.hadRecentInput) audit.cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(stack.url + '/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.hero-art svg').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.eduAudit?.lcp ?? 0)).toBeGreaterThan(0);
  console.log('Local Vite desktop landing', await page.evaluate(() => window.eduAudit));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.hero-art canvas')).toHaveCount(0);
});
