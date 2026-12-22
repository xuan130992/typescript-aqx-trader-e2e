import { buildMarketOrder } from '@src/data/orders';
import { expect, test } from '@src/fixtures/test';
import { expectRecordToMatch } from '@src/utils/assertions';
import { parseNumber } from '@src/utils/number';

test.describe('Transactions, notifications and history', () => {
  test('shows a notification for a new position', async ({ tradePage }) => {
    const order = buildMarketOrder();
    const { orderNo } = await tradePage.placeOrder(order);

    await tradePage.header.openNotifications();

    const notification = tradePage.header.notification('Position Created', orderNo);
    await expect(notification).toContainText(order.symbol);
    await expect(notification).toContainText(`${order.volume} volume(s)`);
  });

  test(
    'keeps an order consistent from open to closed',
    { tag: '@smoke' },
    async ({ tradePage }) => {
      const order = buildMarketOrder();
      const placed = await tradePage.placeOrder(order);
      const { orderNo } = placed;
      const position = await tradePage.positions.record(orderNo);
      const expected = {
        symbol: order.symbol,
        type: order.side,
        volume: order.volume,
        entryPrice: parseNumber(position['Entry Price']),
        stopLoss: placed.stopLoss,
        takeProfit: placed.takeProfit,
      };

      await test.step('Orders & Deals lists the order as filled', async () => {
        await tradePage.ordersAndDeals.open();
        const deal = await tradePage.ordersAndDeals.record(orderNo);
        expectRecordToMatch(deal, expected);
        expect.soft(deal['State'].toUpperCase()).toBe('FILLED');
      });

      await test.step('close the position', async () => {
        await tradePage.positions.open();
        await tradePage.positions.close(orderNo);
        await expect(tradePage.positions.row(orderNo)).toHaveCount(0);
      });

      await test.step('Positions History lists the closed position', async () => {
        await tradePage.positionsHistory.open();
        const history = await tradePage.positionsHistory.record(orderNo);
        expectRecordToMatch(history, expected);
        expect.soft(history['Close Date']).toMatch(/^\d{4}-\d{2}-\d{2}/);
        expect.soft(parseNumber(history['Close Price'])).toBeGreaterThan(0);
      });
    },
  );
});
