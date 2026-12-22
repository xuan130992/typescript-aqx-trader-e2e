import type { Locator, Page } from '@playwright/test';
import { FormFields } from './form-fields';

export class Dialog {
  readonly root: Locator;
  readonly fields: FormFields;

  constructor(page: Page, title: string) {
    this.root = page.getByRole('dialog').filter({ hasText: title });
    this.fields = new FormFields(this.root);
  }

  button(name: string): Locator {
    return this.root.getByRole('button', { name, exact: true });
  }

  /** Value printed next to a caption, e.g. value('Stop Loss') -> "1.0193". */
  async value(caption: string): Promise<string> {
    const text = await this.root
      .locator(
        `xpath=(.//*[normalize-space(text())="${caption}"])[1]/following::*[text()[normalize-space()]][1]`,
      )
      .innerText();
    return text.trim();
  }

  /** Submits this dialog, and the confirmation the app shows on top of it if one is passed. */
  async submit(buttonName: string, confirmation?: Dialog): Promise<void> {
    await this.button(buttonName).click();
    await confirmation?.submit('Confirm');
    await this.root.waitFor({ state: 'hidden' });
  }
}
