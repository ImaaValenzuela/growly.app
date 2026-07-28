import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { defaultDB, mergeDeep } from './db';

const STORAGE_KEY = 'wealthDashboardDB_v1';

export type Currency = 'USD' | 'ARS' | 'EUR' | 'BRL' | 'CHF' | 'GBP';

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

export type MiningEquipment = {
  id: string;
  name: string;
  equipType: 'ASIC' | 'GPU';
  purchaseDate: string;
  purchasePrice: number;
  usefulLifeMonths: number;
  watts: number;
  hashrate: string;
  minedCurrency: string;
  dailyProduction: number;
  electricityCostKwh: number;
};

export type StockTx = {
  id: string;
  date: string;
  type: 'BUY' | 'SELL';
  ticker: string;
  market: string;
  instrumentType: 'STOCK' | 'CEDEAR' | 'BOND' | 'LETRA' | 'ON' | 'FCI' | 'ETF';
  broker: string;
  quantity: number;
  price: number;
  currency: Currency;
  fee: number;
};

export type Dividend = {
  id: string;
  date: string;
  ticker: string;
  amount: number;
  currency: Currency;
  notes: string;
};

export type CultivoType = 'Ninguno' | 'Nogales' | 'Pistachos';

export type RealEstateProperty = {
  id: string;
  name: string;
  type: 'Casa' | 'Departamento' | 'Terreno' | 'Local' | 'Otro';
  address: string;
  purchaseDate: string;
  purchasePrice: number;
  currentValueManual: number;
  currency: Currency;
  monthlyRent: number;
  monthlyExpenses: number;
  annualTaxes: number;
  cultivo: CultivoType;
  plantingYear: number;
  hectareas: number;
  notes: string;
};

export type ZurichContribution = {
  id: string;
  date: string;
  amount: number;
  currency: 'USD' | 'ARS';
  fund: 'Fondo 1' | 'Fondo 2' | 'Ambos';
  notes: string;
};

export type SavingsAccount = {
  id: string;
  name: string;
  type: 'Caja de ahorro' | 'Efectivo físico' | 'Caja de seguridad' | 'Stablecoins' | 'Money Market' | 'Pesos cash';
  currency: Currency;
  balance: number;
  entity: string;
  notes: string;
};

export type Liability = {
  id: string;
  name: string;
  type: 'Tarjeta' | 'Préstamo personal' | 'Hipoteca' | 'Crédito prendario' | 'Deuda familiar' | 'Deuda comercial';
  creditor: string;
  originalAmount: number;
  pendingBalance: number;
  currency: Currency;
  rate: number;
  installment: number;
  nextDueDate: string;
  status: 'Activo' | 'Pagado' | 'En mora';
};

export type IncomeItem = {
  id: string;
  date: string;
  category: string;
  amount: number;
  currency: Currency;
  account: string;
  description: string;
};

export type ExpenseItem = {
  id: string;
  date: string;
  category: string;
  amount: number;
  currency: Currency;
  account: string;
  paymentMethod: 'Efectivo' | 'Tarjeta de débito' | 'Tarjeta de crédito';
  description: string;
  installmentNumber: number | null;
  installmentTotal: number | null;
  installmentGroupId: string | null;
};

export type Goal = {
  id: string;
  name: string;
  category: 'Comprar inmueble' | 'Fondo de emergencia' | 'Libertad financiera' | 'Capital para retiro' | 'Viaje' | 'Otro';
  targetAmount: number;
  currentAmount: number;
  currency: 'USD' | 'ARS';
  targetDate: string;
  notes: string;
};

export type RecurringGoal = {
  id: string;
  name: string;
  amount: number;
  currency: 'USD' | 'ARS';
  destination: 'Ahorro en efectivo/cuenta' | 'Bitcoin' | 'USDT' | 'CEDEARs' | 'Otro';
  destinationDetail: string;
  dayOfMonth: number;
  status: 'Activo' | 'Pausado';
};

export type RecurringContribution = {
  planId: string;
  month: string;
  date: string;
  amount: number;
  currency: 'USD' | 'ARS';
};

export type NetWorthSnapshot = {
  date: string;
  netWorthUSD: number;
  totalAssetsUSD: number;
  totalLiabilitiesUSD: number;
  breakdown: { crypto: number; mining: number; stocks: number; realEstate: number; zurich: number; savingsUsd: number; pesos: number; otros: number };
};

export type StockPriceCacheEntry = { price: number; source: string; updatedAt: number };

export type BenchmarkPoint = { date: string; close: number };
export type InflationPoint = { date: string; valor: number };

export type DBState = {
  settings: {
    twelveDataApiKey: string | null;
    finnhubApiKey: string | null;
    cedearMap: Record<string, string>;
    incomeCategories: string[];
    expenseCategories: string[];
    bankAccounts: string[];
  };
  crypto: CryptoTx[];
  mining: MiningEquipment[];
  stocks: StockTx[];
  dividends: Dividend[];
  realEstate: RealEstateProperty[];
  zurich: ZurichContribution[];
  zurichValorActual: { value: number | null; updatedAt: number | null };
  savings: SavingsAccount[];
  liabilities: Liability[];
  incomes: IncomeItem[];
  expenses: ExpenseItem[];
  goals: Goal[];
  recurringGoals: RecurringGoal[];
  recurringContributions: RecurringContribution[];
  netWorthHistory: NetWorthSnapshot[];
  rebalanceTargets: { crypto: number; mining: number; stocks: number; realEstate: number; zurich: number; savingsUsd: number; pesos: number; otros: number };
  cryptoPricesCache: Record<string, { usd: number }>;
  cryptoPricesUpdatedAt: number | null;
  cryptoFetchFailed: boolean;
  stockPricesCache: Record<string, StockPriceCacheEntry>;
  stockPricesUpdatedAt: number | null;
  stockFetchFailed: boolean;
  fx: { mep: number | null; oficial: number | null; updatedAt: number | null; fetchFailed: boolean };
  fxRatesUSD: { EUR: number | null; BRL: number | null; CHF: number | null; GBP: number | null; updatedAt: number | null; fetchFailed: boolean };
  benchmarkCache: { sp500: BenchmarkPoint[] | null; sp500Failed: boolean; inflacion: InflationPoint[] | null; inflacionFailed: boolean; updatedAt: number | null };
  migratedFromOld: boolean;
};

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
