import { expect, type Locator, type Page } from '@playwright/test';
import type { TableRecord } from '../utils/assertions';

/**
 * One of the four record tables below the chart. Cells are looked up by column title because
 * columns can be hidden or reordered by the user and differ between tabs.
 */
export class DataTable {
  protected readonly tab: Locator;
  protected readonly table: Locator;

  constructor(
    protected readonly page: Page,
    tabName: RegExp,
  ) {
    this.tab = page.getByText(tabName);
    // The chart is also drawn inside a <table>, hence the filter.
    this.table = page.getByRole('table').filter({ hasText: 'Order No.' });
  }

  async open(): Promise<void> {
    await this.tab.click();
    await expect(this.table).toBeVisible();
  }

  row(orderNo: string): Locator {
    return this.table
      .getByRole('row')
      .filter({ has: this.page.getByText(orderNo, { exact: true }) });
  }

  private async columns(): Promise<string[]> {
    const titles = await this.table.getByRole('row').first().locator('th, td').allInnerTexts();
    return titles.map((title) => title.trim());
  }

  protected async cell(orderNo: string, column: string): Promise<Locator> {
    const index = (await this.columns()).indexOf(column);
    if (index < 0) throw new Error(`Column "${column}" is not shown in this table`);
    return this.row(orderNo).first().locator('th, td').nth(index);
  }

  async record(orderNo: string): Promise<TableRecord> {
    const row = this.row(orderNo).first();
    await expect(row, `order ${orderNo} should be listed`).toBeVisible();
    const columns = await this.columns();
    const values = await row.locator('th, td').allInnerTexts();
    return Object.fromEntries(columns.map((name, i) => [name, (values[i] ?? '').trim()]));
  }

  async orderNumbers(): Promise<string[]> {
    const index = (await this.columns()).indexOf('Order No.');
    const rows = await this.table.getByRole('row').all();
    const numbers: string[] = [];
    for (const row of rows.slice(1)) {
      const cells = await row.locator('th, td').allInnerTexts();
      const value = cells[index]?.trim();
      if (value && /^\d+$/.test(value)) numbers.push(value);
    }
    return numbers;
  }
}

/** Open Positions and Pending Orders: the tab title carries a counter, e.g. "Open Positions (2)". */
export class LiveTable extends DataTable {
  async expectCount(count: number): Promise<void> {
    await expect(this.tab).toHaveText(new RegExp(`\\(${count}\\)$`));
  }

  /** Numbers of all listed orders, once the table has caught up with the tab counter. */
  async snapshot(): Promise<string[]> {
    await this.open();
    let numbers: string[] = [];
    await expect(async () => {
      const count = Number((await this.tab.innerText()).match(/\((\d+)\)/)?.[1]);
      numbers = await this.orderNumbers();
      expect(numbers).toHaveLength(count);
    }).toPass({ timeout: 15_000 });
    return numbers;
  }

  async waitForNewOrder(known: string[]): Promise<string> {
    let created: string | undefined;
    await expect
      .poll(
        async () => {
          created = (await this.orderNumbers()).find((no) => !known.includes(no));
          return created;
        },
        { message: 'the new order should be listed (is the market open?)', timeout: 20_000 },
      )
      .toBeDefined();
    return created!;
  }

  protected async clickAction(orderNo: string, column: string): Promise<void> {
    await (await this.cell(orderNo, column)).getByRole('button').click();
  }

  protected async chooseBulkAction(menu: string, option: string): Promise<void> {
    await this.page.getByText(menu, { exact: true }).click();
    await this.page.getByText(option, { exact: true }).click();
  }
}
