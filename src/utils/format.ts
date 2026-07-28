export function num(v: unknown): number {
  const n = parseFloat(String(v));
  return isNaN(n) ? 0 : n;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDate(s?: string | null): string {
  if (!s) return '—';
  const parts = String(s).slice(0, 10).split('-');
  if (parts.length !== 3) return s;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function fmtMoney(amount: number, currency = 'USD'): string {
  const n = num(amount);
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export function fmtNumber(v: number, maxDecimals = 2): string {
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: maxDecimals }).format(num(v));
}
