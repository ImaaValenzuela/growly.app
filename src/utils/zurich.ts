import type { ZurichContribution } from '../store/StoreProvider';
import { sumConverted, type FxRatesUSDState, type FxState, type Unconverted } from './fx';

export function computeZurichTotals(
  zurich: ZurichContribution[],
  zurichValorActual: { value: number | null },
  fx: FxState,
  fxRatesUSD: FxRatesUSDState
): { aportadoUSD: number; unconverted: Unconverted[]; valorActualUSD: number } {
  const aportado = sumConverted(zurich, 'amount', 'currency', fx, fxRatesUSD);
  const valorActual = typeof zurichValorActual.value === 'number' ? zurichValorActual.value : aportado.total;
  return { aportadoUSD: aportado.total, unconverted: aportado.unconverted, valorActualUSD: valorActual };
}
