const FETCH_TIMEOUT_MS = 10000;

function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function fetchDolarRates(): Promise<{ oficial: number | null; mep: number | null; failed: boolean }> {
  try {
    const res = await fetchWithTimeout('https://dolarapi.com/v1/dolares');
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data: Array<{ casa: string; venta: number }> = await res.json();
    const map: Record<string, { casa: string; venta: number }> = {};
    (data || []).forEach((d) => { map[d.casa] = d; });
    return { oficial: map.oficial ? map.oficial.venta : null, mep: map.bolsa ? map.bolsa.venta : null, failed: false };
  } catch (e) {
    console.warn('dolarapi fallo:', e);
    return { oficial: null, mep: null, failed: true };
  }
}

export async function fetchFxRatesUSD(): Promise<{ EUR: number | null; BRL: number | null; CHF: number | null; GBP: number | null; failed: boolean }> {
  try {
    const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data = await res.json();
    const rates = data && data.rates;
    if (!rates) throw new Error('sin rates');
    return { EUR: rates.EUR || null, BRL: rates.BRL || null, CHF: rates.CHF || null, GBP: rates.GBP || null, failed: false };
  } catch (e) {
    console.warn('open.er-api fallo:', e);
    return { EUR: null, BRL: null, CHF: null, GBP: null, failed: true };
  }
}
