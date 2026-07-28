import type { BenchmarkPoint, InflationPoint, NetWorthSnapshot } from '../store/StoreProvider';

const FETCH_TIMEOUT_MS = 10000;

function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function fetchSP500(): Promise<{ series: BenchmarkPoint[] | null; failed: boolean }> {
  try {
    const res = await fetchWithTimeout('https://stooq.com/q/d/l/?s=%5Espx&i=d');
    if (!res.ok) throw new Error(`http ${res.status}`);
    const text = await res.text();
    if (!text || text.slice(0, 4) !== 'Date') throw new Error('formato inesperado (bloqueado)');
    const lines = text.trim().split('\n').slice(1);
    const series = lines
      .map((l) => { const p = l.split(','); return { date: p[0], close: parseFloat(p[4]) }; })
      .filter((p) => p.date && !isNaN(p.close));
    if (!series.length) throw new Error('sin datos');
    return { series, failed: false };
  } catch (e) {
    console.warn('Stooq fallo:', e);
    return { series: null, failed: true };
  }
}

export async function fetchInflacion(): Promise<{ series: InflationPoint[] | null; failed: boolean }> {
  try {
    const res = await fetchWithTimeout('https://api.argentinadatos.com/v1/finanzas/indices/inflacion');
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data: Array<{ fecha: string; valor: number }> = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('formato inesperado');
    return { series: data.map((d) => ({ date: d.fecha, valor: Number(d.valor) || 0 })), failed: false };
  } catch (e) {
    console.warn('ArgentinaDatos fallo:', e);
    return { series: null, failed: true };
  }
}

export type BenchmarkComparison = {
  patrimonio: { date: string; value: number }[];
  sp500: { date: string; value: number }[] | null;
  inflacion: { date: string; value: number }[] | null;
  firstDate: string;
};

export function computeBenchmarkComparison(
  netWorthHistory: NetWorthSnapshot[],
  benchmarkCache: { sp500: BenchmarkPoint[] | null; inflacion: InflationPoint[] | null }
): BenchmarkComparison | null {
  const hist = netWorthHistory.filter((h) => h.netWorthUSD > 0);
  if (hist.length < 1) return null;
  const firstDate = hist[0].date, firstValue = hist[0].netWorthUSD;
  const patrimonio = hist.map((h) => ({ date: h.date, value: (h.netWorthUSD / firstValue) * 100 }));

  let sp500Series: { date: string; value: number }[] | null = null;
  if (benchmarkCache.sp500 && benchmarkCache.sp500.length) {
    const sp = benchmarkCache.sp500.filter((p) => p.date >= firstDate).sort((a, b) => a.date.localeCompare(b.date));
    if (sp.length > 1) {
      const base = sp[0].close;
      sp500Series = sp.map((p) => ({ date: p.date, value: (p.close / base) * 100 }));
    }
  }

  let inflacionSeries: { date: string; value: number }[] | null = null;
  if (benchmarkCache.inflacion && benchmarkCache.inflacion.length) {
    const infl = benchmarkCache.inflacion.filter((p) => (p.date || '').slice(0, 7) >= firstDate.slice(0, 7));
    if (infl.length > 1) {
      let acc = 100;
      inflacionSeries = infl.map((p) => { acc = acc * (1 + p.valor / 100); return { date: p.date, value: acc }; });
    }
  }

  return { patrimonio, sp500: sp500Series, inflacion: inflacionSeries, firstDate };
}
