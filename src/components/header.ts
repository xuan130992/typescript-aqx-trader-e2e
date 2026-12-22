import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The gear and bell icons have no role, name or text, so they are clicked by their fixed
 * distance from the right edge (measured at 1024 and 1600 px wide). If the app gains
 * accessible names or test ids, replace these two offsets with a normal locator.
 */
const ICON_Y = 20;
const BELL_FROM_RIGHT = 26;
const GEAR_FROM_RIGHT = 82;

export class Header {
  private readonly notificationsTitle: Locator;
  private readonly settingsMenuItem: Locator;
  private readonly oneClickLabel: Locator;

  constructor(private readonly page: Page) {
    this.notificationsTitle = page.getByText('Notifications', { exact: true });
    this.settingsMenuItem = page.getByText('Market Display Settings', { exact: true });
    this.oneClickLabel = page.getByText(/^one[- ]click trading$/i);
  }

  private async clickIcon(fromRight: number): Promise<void> {
    const viewport = this.page.viewportSize();
    if (!viewport) throw new Error('A fixed viewport is required to reach the header icons');
    await this.page.mouse.click(viewport.width - fromRight, ICON_Y);
  }

  async openNotifications(): Promise<void> {
    if (!(await this.notificationsTitle.isVisible())) await this.clickIcon(BELL_FROM_RIGHT);
    await expect(this.notificationsTitle).toBeVisible();
  }

  /** Innermost block that holds both the title ("Position Created") and the order number. */
  notification(title: string | RegExp, orderNo: string): Locator {
    return this.page
      .locator('div')
      .filter({ hasText: title })
      .filter({ hasText: `Order No. ${orderNo}` })
      .last();
  }

  /** Looks for the switch on the page, then in the settings menu. False if not offered. */
  async findOneClickTrading(): Promise<boolean> {
    if (await this.oneClickLabel.first().isVisible()) return true;
    await this.clickIcon(GEAR_FROM_RIGHT);
    await expect(this.settingsMenuItem).toBeVisible();
    return this.oneClickLabel.first().isVisible();
  }

  async toggleOneClickTrading(): Promise<void> {
    await this.oneClickLabel
      .first()
      .locator('xpath=following::*[@role="switch" or self::input or self::button][1]')
      .click();
  }
}
