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
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { name: 'Candidate' } } }));
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.policyViolations)).toEqual([]);
});

test('public navigation and sign-up controls fit on desktop, tablet and mobile', async ({ page }, testInfo) => {
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1024, 780, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Get started' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: testInfo.outputPath('public-' + width + '.png'), fullPage: width === 1440 });
  }
});

test('sample feedback works during a slow check and a chosen practice mode opens after login', async ({ page }) => {
  let finish;
  const waiting = new Promise(resolve => { finish = resolve; });
  await page.route('**/api/auth/me', async route => {
    await waiting;
    await route.fulfill({ status: 401, json: {} });
  });
  await page.route('**/api/auth/login', route => route.fulfill({ json: { user: { name: 'Candidate' } } }));
  const check = page.waitForRequest('**/api/auth/me');
  await page.goto('/');
  await check;
  try {
    await page.getByRole('link', { name: 'View sample' }).click();
    await expect(page.getByText('5/12 points')).toBeVisible();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByText('11/12 points')).toBeVisible();
    await page.getByRole('button', { name: 'Open camera practice' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Email address').fill('candidate@example.test');
    await dialog.getByLabel('Password', { exact: true }).fill('test-only');
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Camera Practice' })).toBeVisible();
  } finally {
    finish();
  }
  await expect(page.getByRole('button', { name: 'Open camera' })).toBeEnabled();
});

test('old demo cookies cannot show the private navigation or start a new guest session', async ({ page }) => {
  const requests = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: { name: 'Demo', isDemo: true } } }));
  await page.goto('/#home');
  await expect(page.getByRole('heading', { name: 'Practice for your next interview.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  await expect(page.getByText(/explore demo|exit demo|demo account|try in demo/i)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Get started' }).click();
  await expect(page.getByRole('dialog', { name: 'Create your account' })).toBeVisible();
  expect(requests).not.toContain('/api/auth/demo');
});

test('an unavailable API leaves the public page usable and a retry restores the session', async ({ page }) => {
  let down = true;
  await page.route('**/api/auth/me', route => route.fulfill(down
    ? { status: 503, json: {} } : { json: { user: { name: 'Candidate' } } }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Couldn’t check your session');
  await expect(page.getByRole('button', { name: 'Get started' })).toBeEnabled();
  await page.getByText('Where do my recordings go?').click();
  await expect(page.getByText(/Camera video stays/)).toBeVisible();
  down = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: 'View my reports' })).toBeVisible();
});

test('mobile visitors can open, dismiss, and switch account forms without leaving the page', async ({ page }) => {
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, json: {} }));
  await page.route('**/api/auth/register', route => route.fulfill({ status: 201, json: { user: { name: 'Candidate' } } }));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started' })).toBeInViewport();
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true });
  await signIn.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await signIn.click();
  await dialog.getByRole('button', { name: 'Create an account' }).click();
  await dialog.getByLabel('Full name').fill('Candidate');
  await dialog.getByLabel('Email address').fill('candidate@example.test');
  await dialog.getByLabel('Password', { exact: true }).fill('test-only');
  await dialog.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: 'View my reports' })).toBeVisible();
});

test('the signed-in homepage combines practice, reports and feedback with one header and footer', async ({ page }, testInfo) => {
  await page.route('**/api/reports?*', route => route.fulfill({ json: { items: [] } }));
  await page.goto('/');
  const home = page.getByRole('heading', { name: 'Practice for your next interview.' });
  const reports = page.getByRole('button', { name: 'View my reports' });
  const logo = page.getByRole('button', { name: 'AI Interview Analyzer home' });
  await expect(reports).toBeVisible();
  await expect(home).toBeVisible();
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: /Open (camera practice|voice practice|mock interview)/ })).toHaveCount(3);
  await expect(page.getByText('5/12 points')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('signed-in.png'), fullPage: true });
  await reports.click();
  await expect(page.getByRole('heading', { level: 1, name: 'My Reports' })).toBeVisible();
  await logo.click();
  await expect(page).toHaveURL(/#home$/);
  await expect(home).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'My Reports' })).toBeVisible();
  await page.getByRole('link', { name: 'AI Interview Analyzer home' }).click();
  await page.reload();
  await expect(reports).toBeVisible();
  await expect(home).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('link', { name: 'Start practicing' }).click();
  await page.getByRole('button', { name: 'Open camera practice' }).click();
  await expect(page.getByRole('heading', { name: 'Camera Practice' })).toBeVisible();
  await logo.click();
  await expect(home).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.screenshot({ path: testInfo.outputPath('signed-in-mobile.png') });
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
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Email address').fill('candidate@example.test');
  await page.getByLabel('Password', { exact: true }).fill('test-only');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText(requestId);
});
