import { expect } from '@playwright/test';
import type { Side } from '../types/order';
import { parseNumber } from './number';

export type TableRecord = Record<string, string>;

export interface ExpectedRecord {
  symbol?: string;
  /** Matched case-insensitively: the tables use both "BUY" and "Buy". */
  type?: string;
  volume?: number;
  stopLoss?: number;
  takeProfit?: number;
  price?: number;
  entryPrice?: number;
}

/** Compares the given fields of a table row. Soft, so one run reports every mismatch. */
export function expectRecordToMatch(record: TableRecord, expected: ExpectedRecord): void {
  if (expected.symbol) expect.soft(record['Symbol'], 'Symbol').toBe(expected.symbol);
  if (expected.type) {
    expect.soft(record['Type']?.toUpperCase(), 'Type').toBe(expected.type.toUpperCase());
  }
  const numeric: [string, number | undefined][] = [
    ['Volume', expected.volume],
    ['Stop Loss', expected.stopLoss],
    ['Take Profit', expected.takeProfit],
    ['Price', expected.price],
    ['Entry Price', expected.entryPrice],
  ];
  for (const [column, value] of numeric) {
    if (value !== undefined) {
      expect.soft(parseNumber(record[column] ?? ''), column).toBeCloseTo(value, 5);
    }
  }
}

/** Stop loss and take profit must sit on the correct side of the entry price. */
export function expectProtectionAroundEntry(
  side: Side,
  entry: number,
  stopLoss: number,
  takeProfit: number,
): void {
  const [low, high] = side === 'BUY' ? [stopLoss, takeProfit] : [takeProfit, stopLoss];
  expect.soft(low, 'lower protection level').toBeLessThan(entry);
  expect.soft(high, 'upper protection level').toBeGreaterThan(entry);
}
