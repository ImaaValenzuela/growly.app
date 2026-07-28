import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { Toast } from '../components/common/Toast';
import { useToast } from '../hooks/useToast';
import { CSV_TARGET_FIELDS, csvBuildPreview, parseCsvText, type CsvFieldMapping, type CsvParsedRow } from '../utils/csv';
import { uid } from '../utils/format';

const MODULE_LABELS: Record<string, string> = { crypto: 'Criptomonedas', stocks: 'Acciones/CEDEARs', incomes: 'Ingresos', expenses: 'Gastos' };
const MODULES = Object.keys(CSV_TARGET_FIELDS);

export const CsvImport: React.FC = () => {
  const { updateDB } = useStore();
  const { toastMsg, showToast } = useToast();
  const [moduleKey, setModuleKey] = React.useState('crypto');
  const [rawInput, setRawInput] = React.useState('');
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<string[][]>([]);
  const [mapping, setMapping] = React.useState<CsvFieldMapping>({});
  const [parsed, setParsed] = React.useState<CsvParsedRow[] | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fields = CSV_TARGET_FIELDS[moduleKey];

  const handleParse = () => {
    if (!rawInput.trim()) { showToast('Pegá o subí un CSV primero.'); return; }
    const parsedRows = parseCsvText(rawInput);
    if (parsedRows.length < 2) { showToast('El CSV necesita una fila de encabezado y al menos una fila de datos.'); return; }
    setHeaders(parsedRows[0]);
    setRows(parsedRows.slice(1));
    const initialMapping: CsvFieldMapping = {};
    fields.forEach((f) => { initialMapping[f.key] = { const: '' }; });
    setMapping(initialMapping);
    setParsed(null);
  };

  const handleBuildPreview = () => {
    setParsed(csvBuildPreview(fields, mapping, rows));
  };

  const handleConfirmImport = () => {
    if (!parsed) return;
    const valid = parsed.filter((p) => !p.__errors.length);
    if (!valid.length) { showToast('No hay filas válidas para importar.'); return; }

    updateDB((draft) => {
      const newRows = valid.map((p) => {
        const obj: Record<string, unknown> = { id: uid() };
        fields.forEach((f) => { obj[f.key] = p[f.key]; });
        if (moduleKey === 'crypto') { obj.symbol = String(obj.symbol || '').toUpperCase(); obj.type = String(obj.type || 'BUY').toUpperCase(); obj.exchange = obj.exchange || ''; obj.wallet = obj.wallet || ''; obj.notes = ''; obj.price = obj.price || 0; obj.fee = obj.fee || 0; }
        if (moduleKey === 'stocks') { obj.ticker = String(obj.ticker || '').toUpperCase(); obj.type = String(obj.type || 'BUY').toUpperCase(); obj.market = obj.market || 'BYMA'; obj.instrumentType = obj.instrumentType || 'STOCK'; obj.currency = obj.currency || 'USD'; obj.fee = obj.fee || 0; }
        if (moduleKey === 'incomes') { obj.currency = obj.currency || 'USD'; obj.account = obj.account || 'Efectivo'; }
        if (moduleKey === 'expenses') { obj.currency = obj.currency || 'USD'; obj.account = obj.account || 'Efectivo'; obj.paymentMethod = obj.paymentMethod || 'Efectivo'; obj.installmentNumber = null; obj.installmentTotal = null; obj.installmentGroupId = null; }
        return obj;
      });
      return { [moduleKey]: [...(draft as unknown as Record<string, unknown[]>)[moduleKey], ...newRows] };
    });

    showToast(`${valid.length} registros importados a ${MODULE_LABELS[moduleKey]}.`);
    setParsed(null);
    setHeaders([]);
    setRows([]);
    setRawInput('');
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setRawInput(String(e.target?.result || ''));
    reader.readAsText(file);
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">📥 Importar Movimientos (CSV)</h1>
          <div className="page-sub">Cargá operaciones en lote desde un archivo CSV</div>
        </div>
      </div>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">1. Origen de datos</div></div>
        <div className="form-grid">
          <div className="field">
            <label>Destino</label>
            <select value={moduleKey} onChange={(e) => { setModuleKey(e.target.value); setHeaders([]); setRows([]); setParsed(null); }}>
              {MODULES.map((m) => <option key={m} value={m}>{MODULE_LABELS[m]}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Pegá el contenido del CSV, o subí un archivo</label>
            <textarea rows={6} value={rawInput} onChange={(e) => setRawInput(e.target.value)} placeholder="fecha,tipo,simbolo,cantidad,precio..." />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button className="btn" onClick={() => fileInputRef.current?.click()}>Subir archivo .csv</button>
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          <button className="btn btn-primary" onClick={handleParse}>Leer encabezados</button>
        </div>
      </Card>

      {headers.length > 0 && (
        <Card className="module-card">
          <div className="module-head"><div className="module-head-title">2. Mapeo de columnas</div></div>
          {fields.map((f) => (
            <div className="field-row" key={f.key} style={{ marginBottom: 8 }}>
              <div className="field">
                <label>{f.label}{f.required ? ' *' : ''}</label>
                <select
                  value={'col' in (mapping[f.key] || {}) ? String((mapping[f.key] as { col: number }).col) : '__const__'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMapping((prev) => ({ ...prev, [f.key]: val === '__const__' ? { const: '' } : { col: parseInt(val, 10) } }));
                  }}
                >
                  <option value="__const__">(valor constante)</option>
                  {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Valor constante (si aplica)</label>
                <input
                  type="text"
                  placeholder="dejar vacío si mapea a columna"
                  value={'const' in (mapping[f.key] || {}) ? (mapping[f.key] as { const: string }).const : ''}
                  onChange={(e) => setMapping((prev) => ({ ...prev, [f.key]: { const: e.target.value } }))}
                />
              </div>
            </div>
          ))}
          <button className="btn btn-primary" onClick={handleBuildPreview}>Generar vista previa</button>
        </Card>
      )}

      {parsed && (
        <Card className="module-card">
          <div className="module-head"><div className="module-head-title">3. Vista previa</div></div>
          <div className="table-wrap">
            <table>
              <thead><tr>{fields.map((f) => <th key={f.key}>{f.label}</th>)}<th>Estado</th></tr></thead>
              <tbody>
                {parsed.map((p, i) => (
                  <tr key={i}>
                    {fields.map((f) => <td key={f.key}>{p[f.key] == null ? '' : String(p[f.key])}</td>)}
                    <td>{p.__errors.length ? <span className="text-red">{p.__errors.join(', ')}</span> : <span className="text-green">OK</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-primary" onClick={handleConfirmImport}>Confirmar importación</button>
          </div>
        </Card>
      )}

      <Toast message={toastMsg} />
    </section>
  );
};
