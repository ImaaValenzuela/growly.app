import type { DBState } from '../store/StoreProvider';
import { num } from './format';
import { computeTotals } from './totals';

export type RebalanceCategory = 'crypto' | 'mining' | 'stocks' | 'realEstate' | 'zurich' | 'savingsUsd' | 'pesos' | 'otros';

export type RebalanceRow = { current: number; currentPct: number; targetPct: number; targetAmount: number; diff: number };

export function computeRebalance(db: DBState): { byCategory: Record<RebalanceCategory, RebalanceRow>; total: number } {
  const totals = computeTotals(db);
  const current: Record<RebalanceCategory, number> = {
    crypto: totals.cryptoUSD, mining: totals.miningUSD, stocks: totals.stocksUSD, realEstate: totals.realEstateUSD,
    zurich: totals.zurichUSD, savingsUsd: totals.savingsUsdUSD, pesos: totals.pesosUSD, otros: totals.otrosUSD,
  };
  const total = totals.totalAssetsUSD;
  const targets = db.rebalanceTargets;
  const byCategory = {} as Record<RebalanceCategory, RebalanceRow>;
  (Object.keys(current) as RebalanceCategory[]).forEach((cat) => {
    const targetPct = num(targets[cat]);
    const targetAmount = (total * targetPct) / 100;
    const currentAmount = current[cat];
    byCategory[cat] = { current: currentAmount, currentPct: total > 0 ? (currentAmount / total) * 100 : 0, targetPct, targetAmount, diff: targetAmount - currentAmount };
  });
  return { byCategory, total };
}
