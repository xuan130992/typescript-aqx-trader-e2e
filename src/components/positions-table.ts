import { expect, type Page } from '@playwright/test';
import { Dialog } from './dialogs';
import { LiveTable } from './data-table';

export type BulkClose = 'All Positions' | 'Profitable Positions' | 'Loss Positions';

export class PositionsTable extends LiveTable {
  readonly editDialog: Dialog;
  readonly closeDialog: Dialog;
  private readonly editConfirmation: Dialog;
  private readonly bulkConfirmation: Dialog;

  constructor(page: Page) {
    super(page, /^Open Positions \(\d+\)$/);
    this.editDialog = new Dialog(page, 'Edit Position');
    this.closeDialog = new Dialog(page, 'Confirm To Close Position');
    this.editConfirmation = new Dialog(page, 'Order Confirmation');
    this.bulkConfirmation = new Dialog(page, 'Bulk Close');
  }

  async modify(orderNo: string, levels: { stopLoss: number; takeProfit: number }): Promise<void> {
    await this.clickAction(orderNo, 'Edit');
    const { fields } = this.editDialog;
    await fields.fill(fields.protectionPrice('Stop Loss'), levels.stopLoss);
    await fields.fill(fields.protectionPrice('Take Profit'), levels.takeProfit);
    await this.editDialog.submit('Update Position', this.editConfirmation);
  }

  /** Closes the given volume, or the whole position when no volume is passed. */
  async close(orderNo: string, volume?: number): Promise<void> {
    await this.clickAction(orderNo, 'Close');
    await expect(this.closeDialog.root).toContainText(orderNo);
    // While the page is still loading data, "Max" fills in 0 and the app may clear the volume again.
    // Confirm is then disabled, so nothing has been sent and entering the volume again is safe.
    await expect(async () => {
      await this.closeDialog.button('Max').click({ timeout: 1_000 });
      if (volume !== undefined) {
        const { fields } = this.closeDialog;
        await fields.fill(fields.input('Volume'), volume);
      }
      await this.closeDialog.button('Confirm').click({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await this.closeDialog.root.waitFor({ state: 'hidden' });
  }

  async bulkClose(option: BulkClose): Promise<void> {
    await this.chooseBulkAction('Bulk Close', option);
    await this.bulkConfirmation.submit('Confirm');
  }
}
