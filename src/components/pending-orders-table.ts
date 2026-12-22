import type { Page } from '@playwright/test';
import { acceptPrompt, Dialog } from './dialogs';
import { LiveTable } from './data-table';

export type BulkDelete = 'All Orders' | 'Limit Orders' | 'Stop Orders';

export class PendingOrdersTable extends LiveTable {
  readonly editDialog: Dialog;

  constructor(page: Page) {
    super(page, /^Pending Orders \(\d+\)$/);
    this.editDialog = new Dialog(page, 'Edit Order');
  }

  async modify(
    orderNo: string,
    changes: { price: number; stopLoss: number; takeProfit: number },
  ): Promise<void> {
    await this.clickAction(orderNo, 'Edit');
    const { fields } = this.editDialog;
    await fields.fill(fields.input('Price'), changes.price);
    await fields.fill(fields.protectionPrice('Stop Loss'), changes.stopLoss);
    await fields.fill(fields.protectionPrice('Take Profit'), changes.takeProfit);
    await this.editDialog.submit('Confirm');
  }

  async delete(orderNo: string): Promise<void> {
    await this.clickAction(orderNo, 'Delete');
    await acceptPrompt(this.page);
  }

  async bulkDelete(option: BulkDelete): Promise<void> {
    await this.chooseBulkAction('Bulk Delete', option);
    await acceptPrompt(this.page);
  }
}
