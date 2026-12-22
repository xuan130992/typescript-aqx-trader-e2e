export type Side = 'BUY' | 'SELL';
export type PendingType = 'Limit' | 'Stop' | 'Stop Limit';
export type OrderType = 'Market' | PendingType;
export type Expiry =
  'Good Till Canceled' | 'Good Till Day' | 'Specified Date' | 'Specified Date and Time';

export interface MarketOrder {
  type: 'Market';
  symbol: string;
  side: Side;
  volume: number;
  stopLossPoints?: number;
  takeProfitPoints?: number;
}

export interface PendingOrder {
  type: PendingType;
  symbol: string;
  side: Side;
  volume: number;
  /** Entry price for Limit and Stop, trigger price for Stop Limit. */
  price: number;
  /** Limit price used once a Stop Limit order is triggered. */
  stopLimitPrice?: number;
  stopLossPoints?: number;
  takeProfitPoints?: number;
  expiry: Expiry;
  /** Required for the two "Specified" expiries, as YYYY-MM-DD. */
  expiryDate?: string;
}

export type Order = MarketOrder | PendingOrder;

export interface Quote {
  bid: number;
  ask: number;
  /** Price value of one point, e.g. 0.0001. */
  point: number;
}

/** What the platform showed the user right before the order was sent. */
export interface PlacedOrder {
  orderNo: string;
  stopLoss?: number;
  takeProfit?: number;
}
