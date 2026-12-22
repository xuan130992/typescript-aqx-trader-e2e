import { expect } from '@playwright/test';
import type { Dialog } from '../components/dialogs';
import type { Order, PlacedOrder } from '../types/order';
import { parseNumber } from './number';

/** The confirmation dialog must repeat what was entered in the form. */
export async function expectOrderConfirmation(
  dialog: Dialog,
  order: Order,
  protection: Omit<PlacedOrder, 'orderNo'>,
): Promise<void> {
  await expect.soft(dialog.root).toContainText(order.symbol);
  await expect.soft(dialog.root).toContainText(new RegExp(order.side, 'i'));
  expect.soft(parseNumber(await dialog.value('Volume')), 'confirmed volume').toBe(order.volume);
  if (protection.stopLoss !== undefined) {
    expect
      .soft(parseNumber(await dialog.value('Stop Loss')), 'confirmed stop loss')
      .toBeCloseTo(protection.stopLoss, 5);
  }
  if (protection.takeProfit !== undefined) {
    expect
      .soft(parseNumber(await dialog.value('Take Profit')), 'confirmed take profit')
      .toBeCloseTo(protection.takeProfit, 5);
  }
}
