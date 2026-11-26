import { expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { test } from './fixtures.js';
test('guest can navigate between sign-in, registration and reset forms', async ({
  page,
  stack,
}) => {
  await page.goto(stack.url + '/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByLabel('Account type')).toHaveValue('STUDENT');
  await page.getByRole('link', { name: 'Back to sign in' }).click();
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
});
test('student registers, verifies email, restores a session after reload and signs out', async ({
  page,
  stack,
}) => {
  const email = 'browser-' + randomUUID() + '@example.test',
    password = 'Local test ' + randomUUID();
  await page.goto(stack.url + '/app/admin');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill('Browser Student');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByRole('status')).toContainText('Check your email');
  await page.goto(await stack.verification(email));
  await page.getByRole('button', { name: 'Verify your email' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/student$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your library' })).toBeVisible();
  await page.goto(stack.url + '/app/admin');
  await expect(page).toHaveURL(/\/app\/student$/);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto(stack.url + '/app');
  await expect(page).toHaveURL(/\/login$/);
});
