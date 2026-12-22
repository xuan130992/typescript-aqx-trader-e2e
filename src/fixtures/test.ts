import { test as base } from '@playwright/test';
import { env } from '../config/env';
import { TradePage } from '../pages/trade.page';
import { isFxMarketOpen } from '../utils/market';

interface Fixtures {
  /**
   * Trading page, logged in and with the test symbol selected. Every position or pending order
   * that appears during the test is removed afterwards, also when the test fails; anything that
   * was open before is left alone.
   */
  tradePage: TradePage;
}

export const test = base.extend<Fixtures>({
  tradePage: async ({ page }, use, testInfo) => {
    testInfo.skip(
      !env.ignoreMarketHours && !isFxMarketOpen(),
      'FX market is closed (weekend). Set IGNORE_MARKET_HOURS=true to run anyway.',
    );

    const tradePage = new TradePage(page);
    await tradePage.goto();
    await tradePage.selectSymbol(env.symbol);
    const before = {
      positions: await tradePage.positions.snapshot(),
      pending: await tradePage.pendingOrders.snapshot(),
    };

    await use(tradePage);

    // Reload first: the test may have stopped with a dialog or menu open.
    await tradePage.goto();
    for (const orderNo of await tradePage.positions.snapshot()) {
      if (before.positions.includes(orderNo)) continue;
      await tradePage.positions.close(orderNo);
      await tradePage.positions.row(orderNo).waitFor({ state: 'detached' });
    }
    for (const orderNo of await tradePage.pendingOrders.snapshot()) {
      if (before.pending.includes(orderNo)) continue;
      await tradePage.pendingOrders.delete(orderNo);
      await tradePage.pendingOrders.row(orderNo).waitFor({ state: 'detached' });
    }
  },
});

export { expect } from '@playwright/test';
