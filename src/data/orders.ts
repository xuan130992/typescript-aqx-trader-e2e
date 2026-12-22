import { env } from '../config/env';
import type { Expiry, MarketOrder, PendingOrder, PendingType, Quote, Side } from '../types/order';
import { nextWeekday, pendingPrices } from '../utils/market';

export const SIDES: Side[] = ['BUY', 'SELL'];

/** Far enough from the market that nothing triggers during a test run. */
export const PROTECTION_POINTS = 300;
export const ENTRY_DISTANCE_POINTS = 400;

/** Covers every order type on both sides and every expiry option without a full 24-case matrix. */
export const PENDING_CASES: { side: Side; type: PendingType; expiry: Expiry }[] = [
  { side: 'BUY', type: 'Limit', expiry: 'Good Till Canceled' },
  { side: 'SELL', type: 'Limit', expiry: 'Good Till Day' },
  { side: 'BUY', type: 'Stop', expiry: 'Specified Date' },
  { side: 'SELL', type: 'Stop', expiry: 'Specified Date and Time' },
  { side: 'BUY', type: 'Stop Limit', expiry: 'Good Till Canceled' },
  { side: 'SELL', type: 'Stop Limit', expiry: 'Good Till Day' },
];

export function buildMarketOrder(overrides: Partial<MarketOrder> = {}): MarketOrder {
  return {
    type: 'Market',
    symbol: env.symbol,
    side: 'BUY',
    volume: env.volume,
    stopLossPoints: PROTECTION_POINTS,
    takeProfitPoints: PROTECTION_POINTS,
    ...overrides,
  };
}

export function buildPendingOrder(
  quote: Quote,
  serverDate: string,
  overrides: Partial<PendingOrder> = {},
): PendingOrder {
  const type = overrides.type ?? 'Limit';
  const side = overrides.side ?? 'BUY';
  const expiry = overrides.expiry ?? 'Good Till Canceled';
  return {
    type,
    symbol: env.symbol,
    side,
    volume: env.volume,
    ...pendingPrices(type, side, quote, ENTRY_DISTANCE_POINTS),
    stopLossPoints: PROTECTION_POINTS,
    takeProfitPoints: PROTECTION_POINTS,
    expiry,
    expiryDate: expiry.startsWith('Specified') ? nextWeekday(serverDate) : undefined,
    ...overrides,
  };
}
