import { expect, type Page } from '@playwright/test';
import { acceptPrompt, Dialog } from './dialogs';
import { LiveTable } from './data-table';

export type BulkClose = 'All Positions' | 'Profitable Positions' | 'Loss Positions';

export class PositionsTable extends LiveTable {
  readonly editDialog: Dialog;
  readonly closeDialog: Dialog;

  constructor(page: Page) {
    super(page, /^Open Positions \(\d+\)$/);
    this.editDialog = new Dialog(page, 'Edit Position');
    this.closeDialog = new Dialog(page, 'Confirm To Close Position');
  }

  async modify(orderNo: string, levels: { stopLoss: number; takeProfit: number }): Promise<void> {
    await this.clickAction(orderNo, 'Edit');
    const { fields } = this.editDialog;
    await fields.fill(fields.protectionPrice('Stop Loss'), levels.stopLoss);
    await fields.fill(fields.protectionPrice('Take Profit'), levels.takeProfit);
    await this.editDialog.submit('Update Position');
  }

  /** Closes the given volume, or the whole position when no volume is passed. */
  async close(orderNo: string, volume?: number): Promise<void> {
    await this.clickAction(orderNo, 'Close');
    await expect(this.closeDialog.root).toContainText(orderNo);
    // Until the symbol details have loaded, "Max" fills in 0, and loading then clears the field.
    // Repeat "Max" until the dialog accepts it; only then is it safe to type another volume.
    await expect(async () => {
      await this.closeDialog.button('Max').click();
      await expect(this.closeDialog.button('Confirm')).toBeEnabled({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    if (volume !== undefined) {
      const { fields } = this.closeDialog;
      await fields.fill(fields.input('Volume'), volume);
    }
    await this.closeDialog.submit('Confirm');
  }

  async bulkClose(option: BulkClose): Promise<void> {
    await this.chooseBulkAction('Bulk Close', option);
    await acceptPrompt(this.page);
  }
}
