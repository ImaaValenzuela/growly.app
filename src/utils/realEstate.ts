import type { CultivoType, RealEstateProperty } from '../store/StoreProvider';
import { num } from './format';

const NOGALES_CURVE: Record<number, number> = { 13: 22000, 14: 27000, 15: 30500, 16: 34000, 17: 37500 };
const PISTACHOS_CURVE: Record<number, number> = { 0: 15400, 1: 20000, 2: 25000, 3: 30000, 4: 35000, 5: 40000, 6: 45000, 7: 50000, 8: 55000, 9: 60000, 10: 65000, 11: 70000, 12: 75000, 13: 80000 };

function interpolateCurve(curve: Record<number, number>, age: number): number {
  const ages = Object.keys(curve).map(Number).sort((a, b) => a - b);
  const minAge = ages[0], maxAge = ages[ages.length - 1];
  if (age <= minAge) return curve[minAge];
  if (age >= maxAge) return curve[maxAge];
  for (let i = 0; i < ages.length - 1; i++) {
    const a0 = ages[i], a1 = ages[i + 1];
    if (age >= a0 && age <= a1) {
      if (age === a0) return curve[a0];
      const frac = (age - a0) / (a1 - a0);
      return curve[a0] + (curve[a1] - curve[a0]) * frac;
    }
  }
  return curve[maxAge];
}

export function computeCultivoValue(cultivo: CultivoType | undefined, plantingYear: number | undefined, hectareas: number | undefined): number | null {
  const curve = cultivo === 'Nogales' ? NOGALES_CURVE : cultivo === 'Pistachos' ? PISTACHOS_CURVE : null;
  if (!curve || !plantingYear) return null;
  const age = new Date().getFullYear() - plantingYear;
  const baseValue = interpolateCurve(curve, age);
  return baseValue * ((hectareas || 0.5) / 0.5);
}

export function realEstateCurrentValue(r: RealEstateProperty): number {
  const cultivoVal = computeCultivoValue(r.cultivo, r.plantingYear, r.hectareas);
  return cultivoVal !== null ? cultivoVal : num(r.currentValueManual);
}
