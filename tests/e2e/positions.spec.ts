import { buildMarketOrder } from '@src/data/orders';
import { env } from '@src/config/env';
import { expect, test } from '@src/fixtures/test';
import { parseNumber, roundToPoint } from '@src/utils/number';

test.describe('Open position management', () => {
  test('modifies stop loss and take profit', async ({ tradePage }) => {
    const { point } = await tradePage.orderForm.quote();
    const placed = await tradePage.placeOrder(buildMarketOrder());
    const levels = {
      stopLoss: roundToPoint(placed.stopLoss! - 50 * point, point),
      takeProfit: roundToPoint(placed.takeProfit! + 50 * point, point),
    };

    await tradePage.positions.modify(placed.orderNo, levels);

    await expect(async () => {
      const record = await tradePage.positions.record(placed.orderNo);
      expect(parseNumber(record['Stop Loss'])).toBeCloseTo(levels.stopLoss, 5);
      expect(parseNumber(record['Take Profit'])).toBeCloseTo(levels.takeProfit, 5);
    }).toPass({ timeout: 15_000 });
  });

  test('partially closes a position', async ({ tradePage }) => {
    const { orderNo } = await tradePage.placeOrder(buildMarketOrder());
    const closed = Number((env.volume * 0.4).toFixed(2));
    const remaining = Number((env.volume - closed).toFixed(2));

    await tradePage.positions.close(orderNo, closed);

    await expect
      .poll(async () => parseNumber((await tradePage.positions.record(orderNo))['Volume']))
      .toBe(remaining);
  });

  test('fully closes a position', { tag: '@smoke' }, async ({ tradePage }) => {
    const { orderNo } = await tradePage.placeOrder(buildMarketOrder());

    await tradePage.positions.close(orderNo);

    await expect(tradePage.positions.row(orderNo)).toHaveCount(0);
  });
});
