# AQX Trader E2E tests

End-to-end tests for the AQX Trader web platform, written with Playwright and TypeScript.

## Run

Requires Node.js 20.19 or newer.

```bash
npm install
npx playwright install chromium
```

Create a file named `.env` in the project root with your demo account. Never commit it.

```ini
AQX_ACCOUNT_ID=your-account-id
# Keep the single quotes: the password may contain $ or #
AQX_PASSWORD='your-password'

# Optional, shown with their defaults
BASE_URL=https://aqxtrader.aquariux.com
SYMBOL=EURUSD
VOLUME=0.1
# Set to true to run even when the FX market is expected to be closed (weekend)
IGNORE_MARKET_HOURS=false
```

Then run the tests:

```bash
npm test
```

| Command               | Purpose                        |
| --------------------- | ------------------------------ |
| `npm test`            | Run everything                 |
| `npm run test:smoke`  | Run only tests tagged `@smoke` |
| `npm run test:headed` | Run with a visible browser     |
| `npm run test:ui`     | Playwright UI mode             |
| `npm run report`      | Open the last HTML report      |
| `npm run check`       | Type check and lint            |

**Use a demo account reserved for these tests.** The bulk tests close every open position and
delete every pending order in the account. The tests refuse to run if the page does not show the
`DEMO` badge.

## Structure

```
src/
  config/       environment variables
  data/         order builders and test cases
  fixtures/     `tradePage` fixture: opens the page, cleans up afterwards
  pages/        page objects (login, trade)
  components/   parts of the trade page: order form, tables, dialogs, header
  types/        order types
  utils/        price calculation, parsing, shared assertions
tests/
  setup/        logs in once and saves the session
  e2e/          specs
```

## Coverage

| Requirement                                   | Spec                                               |
| --------------------------------------------- | -------------------------------------------------- |
| 1. Market orders with stop loss / take profit | `market-orders.spec.ts`                            |
| 2. One-Click Trading                          | `one-click-trading.spec.ts`                        |
| 3. Pending orders, order types and expiries   | `pending-orders.spec.ts`                           |
| 4. View, modify, partially close, close       | `positions.spec.ts`                                |
| 5. Bulk close and bulk delete                 | `bulk-operations.spec.ts`                          |
| 6. Transactions, notifications, history       | `trading-records.spec.ts`                          |
| 7. Order details across trading records       | `trading-records.spec.ts`, `market-orders.spec.ts` |

Pending orders cover Limit, Stop and Stop Limit on both sides, and all four expiry options, in six
cases instead of the full 24 combinations.

## Design decisions

- **One worker.** All tests share one account, so parallel tests would see each other's orders.
- **Prices come from the live quote.** Pending orders are placed 400 points from the market, so they
  do not fill during a run. Nothing depends on a fixed price.
- **Table cells are read by column title**, because columns differ between tabs and can be hidden.
- **Clean-up only removes what the test created**, including when the test fails.
- **Locators use roles and visible text.** The form labels are not linked to their inputs, so fields
  are found as "the input after this caption" (`components/form-fields.ts`).

## Assumptions

- The default instrument is EURUSD with 0.1 lot. Change `SYMBOL` and `VOLUME` in `.env`. The volume
  must allow a 40 % partial close.
- Tests are skipped at the weekend, when the FX market is closed. Public holidays are not detected.
- The interface language is English.

## Known limitations

- **One-Click Trading:** no switch was found on the demo account used (checked the trade, markets and
  assets pages and the settings menu on 22 Dec 2026). Both tests look for it and skip with a reason
  if it is missing.
- **Header icons** (gear, bell) have no accessible name, so they are clicked by position in
  `components/header.ts`.
- **Not seen in the app while writing the tests:** the dialogs after "Delete", "Bulk Close",
  "Bulk Delete" and "Update Position", the layout of the "Specified Date" picker's markup, and a
  filled Positions History row. If a test fails in one of these places, check the locator first.
