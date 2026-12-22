import { expect, type Locator, type Page } from '@playwright/test';
import type { Order, PendingOrder, Quote, Side } from '../types/order';
import { parseNumber } from '../utils/number';
import { Dialog } from './dialogs';
import { FormFields } from './form-fields';

/** The "Trade" panel on the right of the trading page. */
export class OrderForm {
  readonly submitButton: Locator;
  readonly confirmation: Dialog;
  private readonly root: Locator;
  private readonly fields: FormFields;

  constructor(private readonly page: Page) {
    this.submitButton = page.getByRole('button', { name: /^place (buy|sell) order$/i });
    // Innermost container that holds both the fields and the submit button.
    this.root = page
      .locator('div')
      .filter({ has: this.submitButton })
      .filter({ hasText: 'Order Type' })
      .last();
    this.fields = new FormFields(this.root);
    this.confirmation = new Dialog(page, 'Order Confirmation');
  }

  /** The BUY/SELL switch, which also shows the live price, e.g. "BUY 1.0695". */
  private sideButton(side: Side): Locator {
    return this.page.getByRole('button', { name: new RegExp(`^${side}\\s*[\\d.,]+$`, 'i') });
  }

  async quote(): Promise<Quote> {
    const pointText = await this.root.getByText(/^One point equals/).innerText();
    return {
      ask: parseNumber(await this.sideButton('BUY').innerText()),
      bid: parseNumber(await this.sideButton('SELL').innerText()),
      point: parseNumber(pointText),
    };
  }

  async fill(order: Order): Promise<void> {
    await this.sideButton(order.side).click();
    await expect(this.submitButton).toHaveText(new RegExp(`place ${order.side} order`, 'i'));
    await this.fields.select('Order Type', order.type);
    // Changing the type redraws the form; wait for it, or the redraw wipes what is typed next.
    await expect(this.root.getByText('Expiry', { exact: true })).toBeVisible({
      visible: order.type !== 'Market',
    });
    await this.fields.fill(this.fields.input('Volume'), order.volume);
    if (order.type !== 'Market') await this.fillPendingFields(order);
    if (order.stopLossPoints) {
      await this.fields.fill(this.fields.protectionPoints('Stop Loss'), order.stopLossPoints);
    }
    if (order.takeProfitPoints) {
      await this.fields.fill(this.fields.protectionPoints('Take Profit'), order.takeProfitPoints);
    }
  }

  private async fillPendingFields(order: PendingOrder): Promise<void> {
    await this.fields.fill(this.fields.input('Price'), order.price);
    if (order.stopLimitPrice !== undefined) {
      await this.fields.fill(this.fields.input('Stop Limit Price'), order.stopLimitPrice);
    }
    await this.fields.select('Expiry', order.expiry);
    if (order.expiryDate) await this.pickExpiryDate(order.expiryDate);
  }

  private async pickExpiryDate(date: string): Promise<void> {
    const field = this.root
      .getByText(/^\d{4}-\d{2}-\d{2}$/)
      .or(this.root.locator('input[value*="-"]'));
    await field.first().click();
    const nextMonth = this.page.getByRole('button', { name: '›' });
    await expect(nextMonth).toBeVisible();
    // Past days are disabled, so the first enabled match is always the upcoming one.
    const day = this.page
      .locator('button:enabled')
      .filter({ hasText: new RegExp(`^${Number(date.slice(-2))}$`) });
    if ((await day.count()) === 0) await nextMonth.click();
    await day.first().click();
  }

  /** Stop loss / take profit prices the form calculated from the points entered. */
  async protection(): Promise<{ stopLoss?: number; takeProfit?: number }> {
    const read = async (kind: 'Stop Loss' | 'Take Profit') => {
      const price = parseNumber(await this.fields.protectionPrice(kind).inputValue());
      return Number.isNaN(price) ? undefined : price;
    };
    return { stopLoss: await read('Stop Loss'), takeProfit: await read('Take Profit') };
  }

  async submit(): Promise<void> {
    await expect(this.submitButton).toBeEnabled();
    await this.submitButton.click();
  }
}
