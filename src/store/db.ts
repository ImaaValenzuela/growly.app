import type { DBState } from './StoreProvider';

export const DEFAULT_INCOME_CATS = ['Salario', 'Freelance', 'Dividendos', 'Intereses', 'Alquileres', 'Ventas', 'Otros'];
export const DEFAULT_EXPENSE_CATS = ['Alimentación', 'Transporte', 'Salud', 'Educación', 'Viajes', 'Servicios', 'Impuestos', 'Compras', 'Ocio', 'Seguros', 'Suscripciones', 'Inversiones', 'Otros'];

export const defaultDB = (): DBState => ({
  settings: {
    twelveDataApiKey: null,
    finnhubApiKey: null,
    cedearMap: {},
    incomeCategories: [...DEFAULT_INCOME_CATS],
    expenseCategories: [...DEFAULT_EXPENSE_CATS],
    bankAccounts: []
  },
  crypto: [], mining: [], stocks: [], dividends: [], realEstate: [],
  zurich: [], zurichValorActual: { value: null, updatedAt: null },
  savings: [], liabilities: [], incomes: [], expenses: [],
  goals: [], recurringGoals: [], recurringContributions: [],
  netWorthHistory: [],
  rebalanceTargets: { crypto: 0, mining: 0, stocks: 0, realEstate: 0, zurich: 0, savingsUsd: 0, pesos: 0, otros: 0 },
  cryptoPricesCache: {}, cryptoPricesUpdatedAt: null, cryptoFetchFailed: false,
  stockPricesCache: {}, stockPricesUpdatedAt: null, stockFetchFailed: false,
  fx: { mep: null, oficial: null, updatedAt: null, fetchFailed: false },
  fxRatesUSD: { EUR: null, BRL: null, CHF: null, GBP: null, updatedAt: null, fetchFailed: false },
  benchmarkCache: { sp500: null, sp500Failed: false, inflacion: null, inflacionFailed: false, updatedAt: null },
  migratedFromOld: false
});

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function mergeDeep<T>(defaults: T, incoming: unknown): T {
  if (incoming === undefined || incoming === null) return defaults;
  if (Array.isArray(defaults)) return (Array.isArray(incoming) ? incoming : defaults) as T;
  if (isPlainObject(defaults)) {
    if (!isPlainObject(incoming)) return defaults;
    const out: Record<string, unknown> = {};
    Object.keys(defaults).forEach((k) => { out[k] = mergeDeep((defaults as Record<string, unknown>)[k], incoming[k]); });
    Object.keys(incoming).forEach((k) => { if (!(k in out)) out[k] = incoming[k]; });
    return out as T;
  }
  return incoming as T;
}
