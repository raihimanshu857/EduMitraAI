import { z } from 'zod';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from './fixtures.js';
import { browserData } from './phase3-data.js';

let data: Awaited<ReturnType<typeof browserData>>;
test.beforeAll(async ({ stack }) => {
  data = await browserData(stack.ai);
  const { CourseModule } = await import('../../apps/api/src/db/catalog.js');
  const plan = await CourseModule.find({ courseId: data.course })
    .sort({ position: 1 })
    .explain('executionStats');
  const checked = z
    .object({
      executionStats: z.object({ nReturned: z.number() }),
      queryPlanner: z.object({ winningPlan: z.unknown() }),
    })
    .parse(plan);
  expect(checked.executionStats.nReturned).toBeGreaterThan(0);
  expect(JSON.stringify(checked.queryPlanner.winningPlan)).toContain('courseId_1_position_1');
});
async function login(page: Page, url: string, user: typeof data.student) {
  await page.goto(url + '/login');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/(student|admin|instructor)$/);
}
async function shot(page: Page, name: string) {
  if (!process.env.EDUMITRA_SCREENSHOTS) return;
  const directory = resolve('docs/screenshots');
  await mkdir(directory, { recursive: true });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: resolve(directory, name + '.png'), animations: 'disabled' });
}
test('student preferences, diagnostic, enrollment, lesson, quiz, tutor and certificate persist', async ({
  page,
  stack,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await login(page, stack.url, data.student);
  await expect(page.getByRole('heading', { name: 'Your library' })).toBeVisible();
  await page.goto(stack.url + '/app/student/onboarding');
  await page.getByLabel('Daily study minutes').fill('45');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.getByText('Learning preferences saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Daily study minutes')).toHaveValue('45');
  await page.getByRole('button', { name: 'Start diagnostic' }).click();
  await page.getByRole('radio', { name: 'Scale', exact: true }).check();
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByText('Assessment submitted. Your skill map is updated.')).toBeVisible();
  await page.goto(stack.url + '/app/student/path');
  await expect(page.getByText(/Visual hierarchy ·/)).toBeVisible();
  await page.goto(stack.url + '/courses/' + data.course);
  await page.getByRole('button', { name: 'Enroll for free' }).click();
  await page.getByRole('button', { name: 'Working with type' }).click();
  await expect(page.getByText('Scale and spacing establish a visual hierarchy.')).toBeVisible();
  await page.getByLabel('Private note').fill('Use a larger heading.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByText('Note saved')).toBeVisible();
  await page.getByRole('button', { name: 'Bookmark lesson' }).click();
  await expect(page.getByText('Bookmark saved')).toBeVisible();
  await page.getByRole('button', { name: 'Mark complete' }).click();
  await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeVisible();
  await shot(page, 'learning-workspace');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Assessments', exact: true }).click();
  await page.getByRole('button', { name: 'Start quiz' }).click();
  await page.getByRole('radio', { name: 'Increase the type size' }).check();
  await page.getByRole('button', { name: 'Submit quiz' }).click();
  await expect(page.getByText(/submitted · Score 100/)).toBeVisible();
  await page.getByRole('button', { name: 'Mitra', exact: true }).click();
  await page.getByLabel('Your question').fill('How does scale affect hierarchy?');
  await page.getByRole('button', { name: 'Send to Mitra' }).click();
  await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('heading', { name: 'Lesson sources' })).toBeVisible();
  await page.goto(stack.url + '/app/student/notebook');
  await expect(page.getByText('Use a larger heading.')).toBeVisible();
  await page.goto(stack.url + '/app/student');
  await expect(page.getByRole('heading', { name: 'Your library' })).toBeVisible();
  await shot(page, 'student-overview');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Open workspace navigation' })).toBeVisible();
  await shot(page, 'student-mobile');
  await page.goto(stack.url + '/app/student/rewards');
  await expect(page.getByRole('link', { name: 'Verify certificate' })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('link', { name: 'Verify certificate' }).click();
  await expect(page.getByText('Foundations of visual design', { exact: true })).toBeVisible();
});
test('instructor authors a course and an administrator approves it for publication', async ({
  page,
  browser,
  stack,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await login(page, stack.url, data.instructor);
  await page.goto(stack.url + '/app/instructor/courses/new');
  await page.getByLabel('Course title').fill('Editorial composition');
  await page.getByLabel('Description').fill('Build a clear typographic composition for a page.');
  await page
    .getByRole('combobox', { name: 'Category', exact: true })
    .selectOption({ label: 'Design' });
  await page.getByRole('button', { name: 'Create draft' }).click();
  await page.getByLabel('Module title').fill('Working with space');
  await page.getByRole('button', { name: 'Add module' }).click();
  await page.getByLabel('Lesson title', { exact: true }).fill('Building a grid');
  await page.locator('textarea[name="content"]').fill('A grid can organize text into columns.');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await expect(page.getByText('Lesson added')).toBeVisible();
  await shot(page, 'instructor-studio');
  await page.getByRole('button', { name: 'Publication', exact: true }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('Current status · pending')).toBeVisible();
  const manager = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  try {
    const admin = await manager.newPage();
    await login(admin, stack.url, data.admin);
    await admin.goto(stack.url + '/app/admin/users');
    await admin.getByLabel('Search users').fill('Meera');
    await expect(admin.getByRole('cell', { name: /Meera Rao/ })).toBeVisible();
    await shot(admin, 'admin-users');
    await admin.goto(stack.url + '/app/admin/courses');
    await expect(admin.getByRole('heading', { name: 'Editorial composition' })).toBeVisible();
    await admin.getByRole('button', { name: 'Approve course' }).click();
    await expect(admin.getByText('Course approved')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Publication', exact: true }).click();
    await expect(page.getByText('Current status · approved')).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Publish course' }).click();
    await expect(page.getByText('Current status · published')).toBeVisible();
    await admin.goto(stack.url + '/app/admin/audit');
    await expect(admin.getByRole('table')).toBeVisible();
  } finally {
    await manager.close();
  }
});
test('checkout verifies a captured payment, accepts a signed webhook and persists the receipt', async ({
  page,
  browser,
  stack,
}) => {
  const db = await import('../../apps/api/src/db/models.js');
  await login(page, stack.url, data.student);
  await page.exposeFunction(
    'testCheckoutCharge',
    (order: string, amount: number, currency: string) => {
      const gatewayOrder = [...stack.gateway.orders.values()].find((row) => row.id === order);
      expect(gatewayOrder).toMatchObject({ amount, currency });
      const charge = stack.gateway.charge(order, 'captured', amount, currency);
      return {
        razorpay_payment_id: charge.id,
        razorpay_order_id: order,
        razorpay_signature: stack.gateway.sign(order + '|' + charge.id),
      };
    },
  );
  // Substitute only Razorpay's third-party JS. All application requests use the real API.
  await page.route('https://checkout.razorpay.com/v1/checkout.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'window.Razorpay=class { constructor(options){this.options=options} on(){} async open(){const o=this.options; o.handler(await window.testCheckoutCharge(o.order_id,o.amount,o.currency));} }',
    }),
  );
  await page.goto(stack.url + '/courses/' + data.paid);
  expect(await db.Enrollment.exists({ userId: data.student.id, courseId: data.paid })).toBeNull();
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await expect(page.getByText('Payment verified')).toBeVisible({ timeout: 20000 });
  const order = await db.Order.findOne({ userId: data.student.id, courseId: data.paid }).orFail();
  const charge = (await stack.gateway.payments(order.providerId!))[0]!;
  const payload = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: charge.id } } },
  });
  const webhook = await page.request.post(stack.url + '/api/v1/payments/webhook', {
    data: payload,
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': stack.gateway.sign(payload, true),
    },
  });
  expect(webhook.status()).toBe(200);
  expect(
    await db.Enrollment.countDocuments({
      userId: data.student.id,
      courseId: data.paid,
      status: 'active',
    }),
  ).toBe(1);
  await page.goto(stack.url + '/app/student/billing');
  await page.getByRole('button', { name: 'View receipt' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download receipt' }).click();
  expect((await download).suggestedFilename()).toContain(String(order._id));
  await page.reload();
  await expect(page.getByRole('button', { name: 'View receipt' })).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Request refund' }).click();
  await expect(page.getByText('Refund requested', { exact: true })).toBeVisible();
  const manager = await browser.newContext();
  try {
    const admin = await manager.newPage();
    await login(admin, stack.url, data.admin);
    await admin.goto(stack.url + '/app/admin/payments');
    admin.once('dialog', (dialog) => dialog.accept());
    await admin.getByRole('button', { name: 'Process refund' }).click();
    await expect(admin.getByText('Refund processed', { exact: true })).toBeVisible();
    expect(
      (await db.Enrollment.findOne({ userId: data.student.id, courseId: data.paid }).orFail())
        .status,
    ).toBe('revoked');
  } finally {
    await manager.close();
  }
});
test('instructor feedback persists in the student assignment view', async ({
  page,
  browser,
  stack,
}) => {
  const db = await import('../../apps/api/src/db/models.js');
  await db.Assignment.create({
    courseId: data.course,
    title: 'Design critique',
    instructions: 'Describe the heading treatment',
    maxPoints: 10,
    dueAt: new Date(Date.now() + 86400000),
  });
  await login(page, stack.url, data.student);
  await page.goto(stack.url + '/courses/' + data.course);
  await page.getByRole('button', { name: 'Enroll for free' }).click();
  await page.getByRole('button', { name: 'Assessments', exact: true }).click();
  await page.getByLabel('Your submission').fill('Increase heading size');
  await page.getByRole('button', { name: 'Submit assignment' }).click();
  await expect(page.getByText('Assignment submitted', { exact: true })).toBeVisible();
  const ctx = await browser.newContext();
  try {
    const teacher = await ctx.newPage();
    await login(teacher, stack.url, data.instructor);
    await teacher.goto(stack.url + '/app/instructor/courses/' + data.course);
    await teacher.getByRole('button', { name: 'Assessments', exact: true }).click();
    await teacher.getByText('Design critique', { exact: true }).click();
    await teacher.getByLabel('Points out of 10').fill('9');
    await teacher.getByLabel('Feedback', { exact: true }).fill('Clear reasoning');
    await teacher.getByRole('button', { name: 'Save grade' }).click();
    await expect(teacher.getByText('Grade saved', { exact: true })).toBeVisible();
    await page.goto(stack.url + '/app/student/courses/' + data.course + '?tab=Assessments');
    await expect(page.getByText(/9\/10.*Clear reasoning/)).toBeVisible();
  } finally {
    await ctx.close();
  }
});
test('role dashboards expose labeled controls and fit mobile and desktop', async ({
  browser,
  stack,
}) => {
  for (const [role, account] of [
    ['student', data.student],
    ['instructor', data.instructor],
    ['admin', data.admin],
  ] as const) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      await login(page, stack.url, account);
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
        await expect(page.locator('.skeleton')).toHaveCount(0);
        await expect
          .poll(
            () =>
              page.evaluate(() =>
                Array.from(document.querySelectorAll('main *, .topbar *'))
                  .filter(
                    (el) =>
                      el.getBoundingClientRect().right > innerWidth + 1 &&
                      !el.closest('.table-wrap'),
                  )
                  .slice(0, 8)
                  .map((el) => el.tagName + '.' + el.className),
              ),
            { message: role + ' ' + width },
          )
          .toEqual([]);
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                if (document.documentElement.scrollWidth <= innerWidth + 1) return [];
                return [
                  'document width ' + document.documentElement.scrollWidth,
                  ...Array.from(document.querySelectorAll('*'))
                    .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
                    .slice(0, 20)
                    .map(
                      (el) =>
                        el.tagName +
                        '#' +
                        el.id +
                        '.' +
                        el.getAttribute('class') +
                        ' ' +
                        Math.round(el.getBoundingClientRect().right),
                    ),
                ];
              }),
            { message: role + ' viewport ' + width },
          )
          .toEqual([]);
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          role + ' ' + width,
        ).toEqual([]);
      }
    } finally {
      await ctx.close();
    }
  }
});
test('catalog recovers after an unavailable response and revoked sessions return to sign in', async ({
  page,
  stack,
}) => {
  await page.route(
    '**/api/v1/courses?*',
    (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'TEMPORARY', message: 'Catalog temporarily unavailable' },
          requestId: 'test-outage',
        }),
      }),
  );
  await page.goto(stack.url + '/explore');
  await expect(page.getByRole('alert')).toContainText('Catalog temporarily unavailable');
  await page.unroute('**/api/v1/courses?*');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('link', { name: /Foundations of visual design/ })).toBeVisible();
  await login(page, stack.url, data.student);
  const session = await page.request.post(stack.url + '/api/v1/auth/refresh', {
    headers: { 'X-Edumitra-Request': '1' },
    data: {},
  });
  expect(session.ok()).toBe(true);
  const { data: auth } = await session.json();
  const logout = await page.request.post(stack.url + '/api/v1/auth/logout', {
    headers: { Authorization: 'Bearer ' + auth.accessToken, 'X-Edumitra-Request': '1' },
    data: {},
  });
  expect(logout.ok()).toBe(true);
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});
