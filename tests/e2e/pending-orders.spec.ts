import { buildPendingOrder, ENTRY_DISTANCE_POINTS, PENDING_CASES } from '@src/data/orders';
import { expect, test } from '@src/fixtures/test';
import { expectRecordToMatch } from '@src/utils/assertions';
import { roundToPoint } from '@src/utils/number';

test.describe('Pending orders', () => {
  for (const { side, type, expiry } of PENDING_CASES) {
    test(`places a ${side} ${type} order, expiry "${expiry}"`, async ({ tradePage }) => {
      const quote = await tradePage.orderForm.quote();
      const order = buildPendingOrder(quote, await tradePage.serverDate(), { side, type, expiry });
      const placed = await tradePage.placeOrder(order);

      const record = await tradePage.pendingOrders.record(placed.orderNo);
      expectRecordToMatch(record, {
        symbol: order.symbol,
        type: `${side} ${type}`,
        volume: order.volume,
        price: order.price,
        stopLoss: placed.stopLoss,
        takeProfit: placed.takeProfit,
      });
      expect.soft(record['Expiry']).toBe(expiry);
      expect.soft(record['Expiry Date']).toContain(order.expiryDate ?? '');
    });
  }

  test('modifies price, stop loss and take profit', async ({ tradePage }) => {
    const quote = await tradePage.orderForm.quote();
    const order = buildPendingOrder(quote, await tradePage.serverDate());
    const { orderNo } = await tradePage.placeOrder(order);

    const price = roundToPoint(order.price - 50 * quote.point, quote.point);
    const changes = {
      price,
      stopLoss: roundToPoint(price - ENTRY_DISTANCE_POINTS * quote.point, quote.point),
      takeProfit: roundToPoint(price + ENTRY_DISTANCE_POINTS * quote.point, quote.point),
    };
    await tradePage.pendingOrders.modify(orderNo, changes);

    await expect(async () => {
      const record = await tradePage.pendingOrders.record(orderNo);
      expect(Number(record['Price'])).toBeCloseTo(changes.price, 5);
      expect(Number(record['Stop Loss'])).toBeCloseTo(changes.stopLoss, 5);
      expect(Number(record['Take Profit'])).toBeCloseTo(changes.takeProfit, 5);
    }).toPass({ timeout: 15_000 });
  });

  test('deletes a single order', async ({ tradePage }) => {
    const quote = await tradePage.orderForm.quote();
    const { orderNo } = await tradePage.placeOrder(
      buildPendingOrder(quote, await tradePage.serverDate()),
    );

    await tradePage.pendingOrders.delete(orderNo);

    await expect(tradePage.pendingOrders.row(orderNo)).toHaveCount(0);
  });
});
