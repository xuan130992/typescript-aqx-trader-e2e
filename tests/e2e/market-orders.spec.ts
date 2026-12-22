import { buildMarketOrder, SIDES } from '@src/data/orders';
import { expect, test } from '@src/fixtures/test';
import { expectProtectionAroundEntry, expectRecordToMatch } from '@src/utils/assertions';
import { parseNumber } from '@src/utils/number';

test.describe('Market orders with stop loss and take profit', () => {
  for (const side of SIDES) {
    test(`places a ${side} market order`, { tag: '@smoke' }, async ({ tradePage }) => {
      const order = buildMarketOrder({ side });
      const placed = await tradePage.placeOrder(order);
      expect(placed.stopLoss).toBeDefined();
      expect(placed.takeProfit).toBeDefined();

      const position = await tradePage.positions.record(placed.orderNo);
      expectRecordToMatch(position, {
        symbol: order.symbol,
        type: side,
        volume: order.volume,
        stopLoss: placed.stopLoss,
        takeProfit: placed.takeProfit,
      });
      expectProtectionAroundEntry(
        side,
        parseNumber(position['Entry Price']),
        placed.stopLoss!,
        placed.takeProfit!,
      );
    });
  }
});
