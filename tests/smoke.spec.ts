import { test, expect, type Page } from '@playwright/test';

// The smoke test runs with a placeholder WalletConnect project ID, so the
// Reown/WalletConnect cloud rejects it (403 + "not found on Allowlist").
// Those errors are expected in this environment and are the only ones ignored.
const WALLETCONNECT_HOSTS = /(^|\.)(walletconnect\.(org|com)|web3modal\.(org|com)|reown\.com)$/;
const isPlaceholderWalletConnectError = (text: string, url: string) => {
  try {
    if (url && WALLETCONNECT_HOSTS.test(new URL(url).hostname)) return true;
  } catch {}
  return /not found on Allowlist - update configuration on cloud\.reown\.com/.test(text);
};

function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (isPlaceholderWalletConnectError(text, msg.location().url)) return;
    errors.push(`${text} @ ${msg.location().url}`);
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

test('home page loads without console errors', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to CryptoLens' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Get Started' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('login page shows the connect wallet button', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Connect Wallet' })).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});
