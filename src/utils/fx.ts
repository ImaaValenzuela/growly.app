import type { Currency } from '../store/StoreProvider';
import { num } from './format';

export type FxState = {
  mep: number | null;
  oficial: number | null;
};

export type FxRatesUSDState = {
  EUR: number | null;
  BRL: number | null;
  CHF: number | null;
  GBP: number | null;
};

export function convertToUSD(amount: unknown, currency: Currency | string | undefined, fx: FxState, fxRatesUSD: FxRatesUSDState): number | null {
  const n = num(amount);
  const cur = (currency || 'USD').toUpperCase();
  if (cur === 'USD') return n;
  if (cur === 'ARS') {
    const mep = fx.mep || fx.oficial;
    if (!mep) return null;
    return n / mep;
  }
  if (cur === 'EUR' || cur === 'BRL' || cur === 'CHF' || cur === 'GBP') {
    const rate = fxRatesUSD[cur];
    if (!rate) return null;
    return n / rate;
  }
  return null;
}

export type Unconverted = { label: string; currency: string; amount: number };

export function sumConverted<T>(
  items: T[],
  amountField: keyof T,
  currencyField: keyof T,
  fx: FxState,
  fxRatesUSD: FxRatesUSDState,
  labelFn?: (item: T) => string
): { total: number; unconverted: Unconverted[] } {
  let total = 0;
  const unconverted: Unconverted[] = [];
  items.forEach((item) => {
    const currency = item[currencyField] as unknown as string;
    const v = convertToUSD(item[amountField], currency, fx, fxRatesUSD);
    if (v === null) {
      unconverted.push({ label: labelFn ? labelFn(item) : '', currency: currency || 'USD', amount: num(item[amountField]) });
    } else {
      total += v;
    }
  });
  return { total, unconverted };
}
