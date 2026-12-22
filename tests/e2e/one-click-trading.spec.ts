import { buildMarketOrder, SIDES } from '@src/data/orders';
import { expect, test } from '@src/fixtures/test';
import { expectRecordToMatch } from '@src/utils/assertions';

test.describe('One-Click Trading', () => {
  for (const side of SIDES) {
    test(`places a ${side} market order without confirmation`, async ({ page, tradePage }) => {
      test.skip(
        !(await tradePage.header.findOneClickTrading()),
        'One-Click Trading is not offered on this account, see "Known limitations" in the README',
      );
      await tradePage.header.toggleOneClickTrading();
      await page.keyboard.press('Escape');

      try {
        const order = buildMarketOrder({ side });
        const placed = await tradePage.placeOrder(order, { oneClick: true });
        const position = await tradePage.positions.record(placed.orderNo);

        expectRecordToMatch(position, {
          symbol: order.symbol,
          type: side,
          volume: order.volume,
          stopLoss: placed.stopLoss,
          takeProfit: placed.takeProfit,
        });
        await expect(tradePage.orderForm.confirmation.root).toBeHidden();
      } finally {
        // The switch is an account setting; leave it off for the other tests.
        await tradePage.goto();
        await tradePage.header.findOneClickTrading();
        await tradePage.header.toggleOneClickTrading();
      }
    });
  }
});
