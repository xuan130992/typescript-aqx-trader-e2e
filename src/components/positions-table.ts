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
    if (volume === undefined) {
      await this.closeDialog.button('Max').click();
    } else {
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
