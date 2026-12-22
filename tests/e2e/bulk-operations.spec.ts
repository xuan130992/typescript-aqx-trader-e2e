import { buildMarketOrder, buildPendingOrder, SIDES } from '@src/data/orders';
import { expect, test } from '@src/fixtures/test';

// These act on everything in the account, so they need a demo account used only for tests.
test.describe('Bulk operations', () => {
  test('closes all open positions', async ({ tradePage }) => {
    for (const side of SIDES) await tradePage.placeOrder(buildMarketOrder({ side }));

    await tradePage.positions.bulkClose('All Positions');

    await tradePage.positions.expectCount(0);
  });

  test('deletes only limit orders, then all remaining orders', async ({ tradePage }) => {
    const quote = await tradePage.orderForm.quote();
    const date = await tradePage.serverDate();
    const limit = await tradePage.placeOrder(buildPendingOrder(quote, date, { type: 'Limit' }));
    const stop = await tradePage.placeOrder(buildPendingOrder(quote, date, { type: 'Stop' }));

    await tradePage.pendingOrders.bulkDelete('Limit Orders');
    await expect(tradePage.pendingOrders.row(limit.orderNo)).toHaveCount(0);
    await expect(tradePage.pendingOrders.row(stop.orderNo)).toBeVisible();

    await tradePage.pendingOrders.bulkDelete('All Orders');
    await tradePage.pendingOrders.expectCount(0);
  });
});
