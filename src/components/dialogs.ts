import { errors, type Locator, type Page } from '@playwright/test';
import { FormFields } from './form-fields';

export class Dialog {
  readonly root: Locator;
  readonly fields: FormFields;

  constructor(
    protected readonly page: Page,
    readonly title: string,
  ) {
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

  /** Submits this dialog and accepts a follow-up confirmation if the app shows one. */
  async submit(buttonName: string): Promise<void> {
    await this.button(buttonName).click();
    await acceptPrompt(this.page, { ignoreTitle: this.title });
    await this.root.waitFor({ state: 'hidden' });
  }
}

/**
 * Accepts a confirmation dialog if one appears. Bulk actions, edits and deletes may or may not
 * ask for confirmation depending on account settings, so its absence is not an error here:
 * callers always assert on the resulting table state.
 */
export async function acceptPrompt(
  page: Page,
  { ignoreTitle, timeout = 3_000 }: { ignoreTitle?: string; timeout?: number } = {},
): Promise<void> {
  const dialog = page.getByRole('dialog');
  const prompt = ignoreTitle ? dialog.filter({ hasNotText: ignoreTitle }) : dialog;
  const accept = prompt.getByRole('button', { name: /^(confirm|delete|delete order|yes|ok)$/i });
  try {
    await accept.first().waitFor({ state: 'visible', timeout });
  } catch (error) {
    if (error instanceof errors.TimeoutError) return;
    throw error;
  }
  await accept.first().click();
}
