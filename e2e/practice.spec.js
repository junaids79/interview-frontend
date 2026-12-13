import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const question = 'How would you reduce repeated queries?';
const transcript = 'I would cache the results for one minute.';
const feedback = {
  criteria: [{ key: 'example', label: 'Example', score: 3, evidence: 'cache the results', explanation: 'Gives a concrete approach.' }],
  total: 3, maximum: 4, nextStep: 'Explain how to handle stale data.',
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.policyViolations.push(event.effectiveDirective));
  });
  // Unmatched requests must never reach a real backend.
  await page.route('**/api/**', route => route.abort());
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { name: 'Demo' } } }));
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.policyViolations)).toEqual([]);
});

test('a recruiter can explore progress without credentials, refresh and exit', async ({ page }) => {
  const user = { name: 'Demo', isDemo: true, demoExpiresAt: new Date(Date.now() + 30 * 60_000).toISOString() };
  let signedIn = false;
  await page.route('**/api/auth/me', route => route.fulfill(signedIn ? { json: { user } } : { status: 401, json: {} }));
  await page.route('**/api/auth/demo', route => {
    signedIn = true;
    return route.fulfill({ status: 201, json: { user } });
  });
  await page.route('**/api/auth/logout', route => {
    signedIn = false;
    return route.fulfill({ json: { success: true } });
  });
  await page.route('**/api/interviews/progress', route => route.fulfill({
    json: { completedInterviews: 2, topics: [{ topic: 'React', answered: 1 }], retries: { compared: 0, recent: [] } },
  }));
  await page.goto('/');
  const demo = page.getByRole('button', { name: 'Explore demo' });
  await demo.click();
  await expect(page.getByRole('heading', { name: 'Practice progress' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Demo session')).toContainText('Live AI is off');
  await page.getByRole('button', { name: 'Exit demo' }).click();
  await expect(demo).toBeVisible();
  expect(signedIn).toBe(false);
});

test('the social preview is available before sign-in and matches its metadata', async ({ page }) => {
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/');
  await expect(page).toHaveTitle('AI Interview Analyzer');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  const url = new URL(image);
  expect(url.protocol).toBe('https:');
  const size = await page.evaluate(async path => {
    const preview = new Image();
    preview.src = path;
    await preview.decode();
    return [preview.naturalWidth, preview.naturalHeight];
  }, url.pathname);
  expect(size).toEqual([1200, 630]);
});

test('camera recording plays locally and only text is sent for feedback', async ({ page }) => {
  const posts = [];
  page.on('request', req => {
    if (req.method() === 'POST') posts.push(req);
  });
  await page.route('**/api/interviews/video-feedback', route => route.fulfill({ json: { feedback } }));
  const response = await page.goto('/#camera-practice');
  expect(response.headers()['content-security-policy']).toContain("media-src 'self' blob:");
  expect(response.headers()['permissions-policy']).toContain('camera=(self)');
  await page.getByLabel('Interview question').fill(question);
  await page.getByLabel('Auto-transcribe speech').uncheck();
  await page.getByRole('button', { name: 'Open camera' }).click();
  await page.getByRole('button', { name: 'Start recording' }).click();
  await expect(page.locator('.video-timer')).toHaveText(/0:0[1-9]/);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  const player = page.getByLabel('Recording playback');
  await expect(player).toHaveAttribute('src', /^blob:/);
  await player.evaluate(video => { video.muted = true; return video.play(); });
  await expect.poll(() => player.evaluate(video => video.currentTime)).toBeGreaterThan(0);
  expect(posts).toHaveLength(0);
  await page.getByLabel('Transcript', { exact: true }).fill(transcript);
  await page.getByRole('button', { name: 'Get answer feedback' }).click();
  await expect(page.getByText(feedback.nextStep)).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(posts[0].postDataJSON()).toEqual({ question, mode: 'technical', transcript });
});

test('a saved report downloads as a branded PDF under the production policy', async ({ page }) => {
  await page.route('**/api/reports/sample', route => route.fulfill({
    json: { sessionMode: 'technical', question, transcript, rubricFeedback: feedback, createdAt: '2026-01-01T12:00:00Z' },
  }));
  const response = await page.goto('/#reports/sample');
  expect(response.headers()['content-security-policy']).toContain("script-src 'self'");
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const download = await pending;
  const pdf = await readFile(await download.path(), 'latin1');
  expect(pdf).toMatch(/^%PDF-/);
  expect(pdf).toContain('/Creator (AI Interview Analyzer)');
  expect(pdf).toContain(transcript);
});

test('a sign-in failure shows the API request ID for support', async ({ page }) => {
  const requestId = 'd01167b3-28d2-49a5-aa18-4afd46ac147f';
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, json: {} }));
  await page.route('**/api/auth/login', route => route.fulfill({
    status: 500, json: { message: 'Please try again.', requestId },
  }));
  await page.goto('/');
  await page.getByLabel('Email address').fill('candidate@example.test');
  await page.getByLabel('Password', { exact: true }).fill('test-only');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText(requestId);
});
