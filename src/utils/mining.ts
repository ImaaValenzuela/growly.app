import type { MiningEquipment } from '../store/StoreProvider';
import { num, todayStr } from './format';

function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return new Date(y, m - 1, d);
}

export function computeBookValue(purchasePrice: number, purchaseDateStr: string, usefulLifeMonths: number): number {
  const purchase = parseLocalDate(purchaseDateStr);
  if (!purchase) return purchasePrice;
  const now = parseLocalDate(todayStr())!;
  let monthsElapsed = (now.getFullYear() - purchase.getFullYear()) * 12 + (now.getMonth() - purchase.getMonth());
  if (now.getDate() < purchase.getDate()) monthsElapsed -= 1;
  monthsElapsed = Math.max(0, monthsElapsed);
  const frac = Math.min(1, monthsElapsed / (usefulLifeMonths || 36));
  return purchasePrice * (1 - frac);
}

export function computeDailyElectricityCost(watts: number, costPerKwhARS: number): number {
  return (watts / 1000) * 24 * costPerKwhARS;
}

export function computeMiningTotals(mining: MiningEquipment[]) {
  let totalInvestment = 0, bookValue = 0, dailyElectricityARS = 0;
  mining.forEach((m) => {
    totalInvestment += num(m.purchasePrice);
    bookValue += computeBookValue(num(m.purchasePrice), m.purchaseDate, num(m.usefulLifeMonths) || 36);
    dailyElectricityARS += computeDailyElectricityCost(num(m.watts), num(m.electricityCostKwh));
  });
  return { totalInvestment, bookValue, dailyElectricityARS };
}
