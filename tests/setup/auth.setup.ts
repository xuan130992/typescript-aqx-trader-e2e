import { expect, test as setup } from '@playwright/test';
import { env, STORAGE_STATE } from '@src/config/env';
import { LoginPage } from '@src/pages/login.page';

setup('log in to the demo account', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(env.accountId, env.password);

  await expect(page).toHaveURL(/\/web\/trade/);
  await expect(page.getByText('DEMO', { exact: true }).first()).toBeVisible();
  await page.context().storageState({ path: STORAGE_STATE });
});
