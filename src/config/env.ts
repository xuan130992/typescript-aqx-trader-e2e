import path from 'node:path';
import dotenv from 'dotenv';

const ROOT = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

export const STORAGE_STATE = path.join(ROOT, '.auth/user.json');

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const env = {
  baseUrl: process.env.BASE_URL || 'https://aqxtrader.aquariux.com',
  symbol: process.env.SYMBOL || 'EURUSD',
  volume: Number(process.env.VOLUME || '0.1'),
  ignoreMarketHours: process.env.IGNORE_MARKET_HOURS === 'true',
  // Read lazily so that lint, typecheck and `--list` work without credentials.
  get accountId() {
    return required('AQX_ACCOUNT_ID');
  },
  get password() {
    return required('AQX_PASSWORD');
  },
};
