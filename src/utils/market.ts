import type { PendingType, Quote, Side } from '../types/order';
import { roundToPoint } from './number';

/**
 * Rough FX trading week: Sunday 22:00 UTC to Friday 21:00 UTC.
 * Holidays are not covered, see "Assumptions" in the README.
 */
export function isFxMarketOpen(now = new Date()): boolean {
  const day = now.getUTCDay();
  const hour = now.getUTCHours();
  if (day === 6) return false;
  if (day === 0) return hour >= 22;
  if (day === 5) return hour < 21;
  return true;
}

/**
 * Prices the broker accepts and that stay far enough from the market not to fill:
 *   Limit      - better than the market (buy below, sell above)
 *   Stop       - worse than the market  (buy above, sell below)
 *   Stop Limit - trigger like Stop, then a limit price better than the trigger
 */
export function pendingPrices(
  type: PendingType,
  side: Side,
  quote: Quote,
  distancePoints: number,
): { price: number; stopLimitPrice?: number } {
  const distance = distancePoints * quote.point;
  const up = side === 'BUY' ? 1 : -1;
  const market = side === 'BUY' ? quote.ask : quote.bid;
  const direction = type === 'Limit' ? -up : up;
  const price = roundToPoint(market + direction * distance, quote.point);
  if (type !== 'Stop Limit') return { price };
  return { price, stopLimitPrice: roundToPoint(price - (up * distance) / 2, quote.point) };
}

/** Next weekday after the given YYYY-MM-DD date. */
export function nextWeekday(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  do {
    next.setUTCDate(next.getUTCDate() + 1);
  } while ([0, 6].includes(next.getUTCDay()));
  return next.toISOString().slice(0, 10);
}
