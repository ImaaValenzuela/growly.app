import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

const STORAGE_KEY = 'wealthDashboardDB_v1';
const DEFAULT_INCOME_CATS = ['Salario','Freelance','Dividendos','Intereses','Alquileres','Ventas','Otros'];
const DEFAULT_EXPENSE_CATS = ['Alimentación','Transporte','Salud','Educación','Viajes','Servicios','Impuestos','Compras','Ocio','Seguros','Suscripciones','Inversiones','Otros'];

export type CryptoTxType = 'BUY' | 'SELL' | 'TRANSFER' | 'STAKING' | 'AIRDROP' | 'FORK' | 'SPLIT';

export type CryptoTx = {
  id: string;
  date: string;
  type: CryptoTxType;
  symbol: string;
  exchange: string;
  quantity: number;
  price: number;
  fee: number;
  wallet: string;
  notes: string;
};

type DBState = {
  settings: {
    twelveDataApiKey: string | null;
    finnhubApiKey: string | null;
    cedearMap: Record<string, string>;
    incomeCategories: string[];
    expenseCategories: string[];
    bankAccounts: any[];
  };
  crypto: CryptoTx[];
  mining: any[];
  stocks: any[];
  dividends: any[];
  realEstate: any[];
  zurich: any[];
  zurichValorActual: { value: number | null; updatedAt: number | null };
  savings: any[];
  liabilities: any[];
  incomes: any[];
  expenses: any[];
  goals: any[];
  recurringGoals: any[];
  recurringContributions: any[];
  netWorthHistory: any[];
  rebalanceTargets: { crypto: number; mining: number; stocks: number; realEstate: number; zurich: number; savingsUsd: number; pesos: number; otros: number };
  cryptoPricesCache: Record<string, { usd: number }>;
  cryptoPricesUpdatedAt: number | null;
  cryptoFetchFailed: boolean;
  stockPricesCache: any;
  fx: { mep: number | null; oficial: number | null; updatedAt: number | null; fetchFailed: boolean };
  fxRatesUSD: { EUR: number | null; BRL: number | null; CHF: number | null; GBP: number | null; updatedAt: number | null; fetchFailed: boolean };
  benchmarkCache: { sp500: number | null; sp500Failed: boolean; inflacion: number | null; inflacionInteranual: number | null; inflacionFailed: boolean; updatedAt: number | null };
  migratedFromOld: boolean;
};

const defaultDB = (): DBState => ({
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
  stockPricesCache: {},
  fx: { mep: null, oficial: null, updatedAt: null, fetchFailed: false },
  fxRatesUSD: { EUR: null, BRL: null, CHF: null, GBP: null, updatedAt: null, fetchFailed: false },
  benchmarkCache: { sp500: null, sp500Failed: false, inflacion: null, inflacionInteranual: null, inflacionFailed: false, updatedAt: null },
  migratedFromOld: false
});

function isPlainObject(v: any) { return v && typeof v === 'object' && !Array.isArray(v); }

function mergeDeep(defaults: any, incoming: any): any {
  if (incoming === undefined || incoming === null) return defaults;
  if (Array.isArray(defaults)) return Array.isArray(incoming) ? incoming : defaults;
  if (isPlainObject(defaults)) {
    if (!isPlainObject(incoming)) return defaults;
    const out: any = {};
    Object.keys(defaults).forEach((k) => { out[k] = mergeDeep(defaults[k], incoming[k]); });
    Object.keys(incoming).forEach((k) => { if (!(k in out)) out[k] = incoming[k]; });
    return out;
  }
  return incoming;
}

type StoreContextType = {
  db: DBState;
  updateDB: (updater: (draft: DBState) => void | Partial<DBState>) => void;
};

const StoreContext = createContext<StoreContextType | null>(null);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [db, setDb] = useState<DBState>(() => {
    const defaultData = defaultDB();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData;
      return mergeDeep(defaultData, JSON.parse(raw));
    } catch (e) {
      console.warn('No se pudo leer la base guardada, se usa una nueva.', e);
      return defaultData;
    }
  });

  // Save to localStorage when db changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error('No se pudo guardar (localStorage lleno o bloqueado).', e);
    }
  }, [db]);

  const updateDB = (updater: (draft: DBState) => void | Partial<DBState>) => {
    setDb((prev) => {
      // Create a shallow copy to modify or merge
      // For deeper updates, users of this function will need to spread correctly or we'd add Immer
      // Since Immer is not installed, we provide a basic shallow merge or functional update
      const clone = { ...prev };
      const partial = updater(clone);
      if (partial) {
         return { ...clone, ...partial };
      }
      return clone;
    });
  };

  return (
    <StoreContext.Provider value={{ db, updateDB }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
