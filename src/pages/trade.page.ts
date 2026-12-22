import { expect, type Locator, type Page } from '@playwright/test';
import { DataTable } from '../components/data-table';
import { Header } from '../components/header';
import { OrderForm } from '../components/order-form';
import { PendingOrdersTable } from '../components/pending-orders-table';
import { PositionsTable } from '../components/positions-table';
import type { Order, PlacedOrder } from '../types/order';
import { expectOrderConfirmation } from '../utils/confirmation';

export class TradePage {
  readonly header: Header;
  readonly orderForm: OrderForm;
  readonly positions: PositionsTable;
  readonly pendingOrders: PendingOrdersTable;
  readonly positionsHistory: DataTable;
  readonly ordersAndDeals: DataTable;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.orderForm = new OrderForm(page);
    this.positions = new PositionsTable(page);
    this.pendingOrders = new PendingOrdersTable(page);
    this.positionsHistory = new DataTable(page, /^Positions History$/);
    this.ordersAndDeals = new DataTable(page, /^Orders & Deals$/);
  }

  async goto(): Promise<void> {
    await this.page.goto('/web/trade');
    // Safety net: these tests place orders, so refuse to run on anything but a demo account.
    await expect(this.page.getByText('DEMO', { exact: true }).first()).toBeVisible();
    await expect(this.orderForm.submitButton).toBeVisible();
  }

  /** Symbol shown above the chart: one of the few texts right before the "Last Price" caption. */
  private selectedSymbol(symbol: string): Locator {
    return this.page.locator(
      `xpath=//*[normalize-space(text())="Last Price"]` +
        `/preceding::*[text()[normalize-space()]][position()<=3][normalize-space()="${symbol}"]`,
    );
  }

  async selectSymbol(symbol: string): Promise<void> {
    if ((await this.selectedSymbol(symbol).count()) > 0) return;
    await this.page.getByPlaceholder('Symbol / Name').fill(symbol);
    await this.page.getByText(symbol, { exact: true }).first().click();
    await expect(this.selectedSymbol(symbol)).toBeVisible();
  }

  /** Server date as YYYY-MM-DD, taken from "Server Time : 2026-12-22 14:41:22". */
  async serverDate(): Promise<string> {
    const text = await this.page.getByText(/^Server Time/).innerText();
    const date = text.match(/\d{4}-\d{2}-\d{2}/)?.[0];
    if (!date) throw new Error(`Cannot read the server date from "${text}"`);
    return date;
  }

  /**
   * After an order the app reloads the tables twice, and the second reload resets any edit or
   * close dialog that is already open. That reload always ends with the positions request
   * followed by the pending orders request.
   */
  private async waitForTablesRefresh(): Promise<void> {
    await this.page.waitForResponse((response) => /\/order\/v1(\?|$)/.test(response.url()));
    await this.page.waitForResponse((response) =>
      /\/order\/v1\/pending(\?|$)/.test(response.url()),
    );
  }

  /**
   * Places an order and returns its number once it is listed. With One-Click Trading the
   * confirmation dialog must not appear; otherwise its content is checked before confirming.
   */
  async placeOrder(order: Order, { oneClick = false } = {}): Promise<PlacedOrder> {
    const table = order.type === 'Market' ? this.positions : this.pendingOrders;
    const known = await table.snapshot();

    await this.selectSymbol(order.symbol);
    await this.orderForm.fill(order);
    const protection = await this.orderForm.protection();

    const { confirmation } = this.orderForm;
    if (!oneClick) {
      await this.orderForm.submit();
      await expect(confirmation.root).toBeVisible();
      await expectOrderConfirmation(confirmation, order, protection);
    }
    await Promise.all([
      this.waitForTablesRefresh(),
      oneClick ? this.orderForm.submit() : confirmation.submit('Confirm'),
    ]);
    const orderNo = await table.waitForNewOrder(known);
    if (oneClick) await expect(confirmation.root).toBeHidden();
    return { orderNo, ...protection };
  }
}
