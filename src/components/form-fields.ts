import { expect, type Locator } from '@playwright/test';

/**
 * Field helpers for the order form and the edit/close dialogs.
 *
 * The app does not link its labels to its inputs (no <label for>, no aria-label), so
 * getByLabel() finds nothing. A field is therefore "the first input after this caption",
 * which is how a user reads the form and does not depend on CSS classes or nesting.
 */
export class FormFields {
  constructor(private readonly scope: Locator) {}

  private after(caption: string, step: string): Locator {
    return this.scope.locator(
      `xpath=(.//*[normalize-space(text())="${caption}"])[1]/following::${step}`,
    );
  }

  input(caption: string, position = 1): Locator {
    return this.after(caption, `input[@placeholder][${position}]`);
  }

  private dropdown(caption: string): Locator {
    return this.after(caption, '*[normalize-space()!=""][1]');
  }

  async fill(input: Locator, value: number | string): Promise<void> {
    await input.fill(String(value));
    // Leaving the field makes the app recalculate the linked price/points field.
    await input.press('Tab');
  }

  async select(caption: string, option: string): Promise<void> {
    const control = this.dropdown(caption);
    if ((await control.innerText()).trim() === option) return;
    await control.click();
    // The current value and the list entry share the same text; the list comes last.
    await this.scope.getByText(option, { exact: true }).last().click();
    await expect(control).toHaveText(option);
  }

  // "Stop Loss" and "Take Profit" are headings, each followed by a price and a points input.
  readonly protectionPrice = (kind: 'Stop Loss' | 'Take Profit'): Locator => this.input(kind, 1);
  readonly protectionPoints = (kind: 'Stop Loss' | 'Take Profit'): Locator => this.input(kind, 2);
}
