import type { Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/web/login');
  }

  async login(accountId: string, password: string): Promise<void> {
    await this.page.getByPlaceholder('Enter your account ID').fill(accountId);
    await this.page.getByPlaceholder('Enter your password').fill(password);
    await this.page.getByRole('button', { name: 'Log In' }).click();
  }
}
