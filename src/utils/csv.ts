function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export type CsvTargetField = { key: string; label: string; required?: boolean; numeric?: boolean };

export const CSV_TARGET_FIELDS: Record<string, CsvTargetField[]> = {
  crypto: [
    { key: 'date', label: 'Fecha', required: true }, { key: 'type', label: 'Tipo (BUY/SELL/...)', required: true }, { key: 'symbol', label: 'Símbolo', required: true },
    { key: 'exchange', label: 'Exchange' }, { key: 'quantity', label: 'Cantidad', required: true, numeric: true }, { key: 'price', label: 'Precio', numeric: true },
    { key: 'fee', label: 'Comisión', numeric: true }, { key: 'wallet', label: 'Wallet' },
  ],
  stocks: [
    { key: 'date', label: 'Fecha', required: true }, { key: 'type', label: 'Tipo (BUY/SELL)', required: true }, { key: 'ticker', label: 'Ticker', required: true },
    { key: 'market', label: 'Mercado' }, { key: 'instrumentType', label: 'Instrumento' }, { key: 'broker', label: 'Broker' },
    { key: 'quantity', label: 'Cantidad', required: true, numeric: true }, { key: 'price', label: 'Precio', required: true, numeric: true },
    { key: 'currency', label: 'Moneda' }, { key: 'fee', label: 'Comisión', numeric: true },
  ],
  incomes: [
    { key: 'date', label: 'Fecha', required: true }, { key: 'category', label: 'Categoría', required: true }, { key: 'amount', label: 'Monto', required: true, numeric: true },
    { key: 'currency', label: 'Moneda' }, { key: 'account', label: 'Cuenta' }, { key: 'description', label: 'Descripción' },
  ],
  expenses: [
    { key: 'date', label: 'Fecha', required: true }, { key: 'category', label: 'Categoría', required: true }, { key: 'amount', label: 'Monto', required: true, numeric: true },
    { key: 'currency', label: 'Moneda' }, { key: 'account', label: 'Cuenta' }, { key: 'paymentMethod', label: 'Método de pago' }, { key: 'description', label: 'Descripción' },
  ],
};

export function parseCsvText(text: string): string[][] {
  const firstLine = text.split(/\r?\n/)[0] || '';
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let i = 0, field = '', row: string[] = [], inQuotes = false;
  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i += 2; continue; } inQuotes = false; i++; continue; }
      field += c; i++; continue;
    } else {
      if (c === '"') { inQuotes = true; i++; continue; }
      if (c === delimiter) { row.push(field); field = ''; i++; continue; }
      if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); field = ''; row = []; i++; continue; }
      field += c; i++; continue;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''));
}

export function normalizeNumberFlexible(str: unknown): number {
  if (typeof str === 'number') return str;
  let s = String(str == null ? '' : str).trim();
  if (!s) return NaN;
  s = s.replace(/[^0-9.,-]/g, '');
  const hasComma = s.indexOf(',') >= 0, hasDot = s.indexOf('.') >= 0;
  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (hasComma) {
    s = s.replace(',', '.');
  }
  return parseFloat(s);
}

export function normalizeDateFlexible(str: unknown): string | null {
  const s = String(str == null ? '' : str).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${pad(parseInt(m[2], 10))}-${pad(parseInt(m[1], 10))}`;
  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return `${m[3]}-${pad(parseInt(m[2], 10))}-${pad(parseInt(m[1], 10))}`;
  return null;
}

export type CsvFieldMapping = Record<string, { col: number } | { const: string }>;

export type CsvParsedRow = {
  __errors: string[];
  [key: string]: string | number | null | string[];
};

export function csvBuildPreview(fields: CsvTargetField[], mapping: CsvFieldMapping, rows: string[][]): CsvParsedRow[] {
  return rows.map((row) => {
    const obj: CsvParsedRow = { __errors: [] };
    fields.forEach((f) => {
      const m = mapping[f.key];
      const raw = 'const' in m ? m.const : row[m.col];
      let value: string | number | null;
      if (f.key === 'date') value = normalizeDateFlexible(raw);
      else if (f.numeric) value = normalizeNumberFlexible(raw);
      else value = (raw == null ? '' : String(raw)).trim();
      obj[f.key] = value;
      if (f.required && (value === null || value === '' || (f.numeric && typeof value === 'number' && isNaN(value)))) {
        obj.__errors.push(`${f.label} inválido`);
      }
    });
    return obj;
  });
}
