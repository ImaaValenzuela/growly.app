import React from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { Toast } from '../components/common/Toast';
import { RefreshIcon } from '../components/common/icons';
import { useToast } from '../hooks/useToast';
import { useStore } from '../store/StoreProvider';
import { DEFAULT_EXPENSE_CATS, DEFAULT_INCOME_CATS, defaultDB, mergeDeep } from '../store/db';
import { fetchDolarRates, fetchFxRatesUSD } from '../utils/dolar';
import { fmtMoney, todayStr } from '../utils/format';

function ChipList({ items, onRemove }: { items: string[]; onRemove: (i: number) => void }) {
  return (
    <div className="chip-row">
      {items.length ? items.map((item, i) => (
        <span className="chip" key={`${item}-${i}`}>{item}<button onClick={() => onRemove(i)}>✕</button></span>
      )) : <span className="info-note">Sin elementos cargados.</span>}
    </div>
  );
}

export const Settings: React.FC = () => {
  const { db, updateDB } = useStore();
  const { toastMsg, showToast } = useToast();
  const [fxLoading, setFxLoading] = React.useState(false);
  const [newIncomeCat, setNewIncomeCat] = React.useState('');
  const [newExpenseCat, setNewExpenseCat] = React.useState('');
  const [newBankAccount, setNewBankAccount] = React.useState('');
  const [cedearTicker, setCedearTicker] = React.useState('');
  const [cedearSymbol, setCedearSymbol] = React.useState('');
  const [resetConfirm, setResetConfirm] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const refreshFx = async () => {
    setFxLoading(true);
    const [dolar, rates] = await Promise.all([fetchDolarRates(), fetchFxRatesUSD()]);
    updateDB(() => ({
      fx: { mep: dolar.mep, oficial: dolar.oficial, updatedAt: Date.now(), fetchFailed: dolar.failed },
      fxRatesUSD: { EUR: rates.EUR, BRL: rates.BRL, CHF: rates.CHF, GBP: rates.GBP, updatedAt: Date.now(), fetchFailed: rates.failed },
    }));
    setFxLoading(false);
    showToast('Cotizaciones actualizadas.');
  };

  const saveApiKeys = (twelveDataApiKey: string, finnhubApiKey: string) => {
    updateDB((draft) => ({ settings: { ...draft.settings, twelveDataApiKey: twelveDataApiKey || null, finnhubApiKey: finnhubApiKey || null } }));
  };

  const addCedearMap = () => {
    if (!cedearTicker.trim() || !cedearSymbol.trim()) return;
    updateDB((draft) => ({ settings: { ...draft.settings, cedearMap: { ...draft.settings.cedearMap, [cedearTicker.toUpperCase().trim()]: cedearSymbol.trim() } } }));
    setCedearTicker(''); setCedearSymbol('');
  };
  const removeCedearMap = (key: string) => {
    updateDB((draft) => {
      const next = { ...draft.settings.cedearMap };
      delete next[key];
      return { settings: { ...draft.settings, cedearMap: next } };
    });
  };

  const addCategory = (kind: 'income' | 'expense', value: string) => {
    if (!value.trim()) return;
    updateDB((draft) => ({
      settings: {
        ...draft.settings,
        incomeCategories: kind === 'income' ? [...draft.settings.incomeCategories, value.trim()] : draft.settings.incomeCategories,
        expenseCategories: kind === 'expense' ? [...draft.settings.expenseCategories, value.trim()] : draft.settings.expenseCategories,
      },
    }));
    if (kind === 'income') setNewIncomeCat(''); else setNewExpenseCat('');
  };
  const removeCategory = (kind: 'income' | 'expense', idx: number) => {
    updateDB((draft) => {
      const key = kind === 'income' ? 'incomeCategories' : 'expenseCategories';
      const arr = [...draft.settings[key]];
      arr.splice(idx, 1);
      if (!arr.length) {
        const defaults = kind === 'income' ? DEFAULT_INCOME_CATS : DEFAULT_EXPENSE_CATS;
        arr.push(...defaults);
        showToast('Sin categorías: se restauraron las de fábrica.');
      }
      return { settings: { ...draft.settings, [key]: arr } };
    });
  };

  const addBankAccount = () => {
    if (!newBankAccount.trim()) return;
    updateDB((draft) => ({ settings: { ...draft.settings, bankAccounts: [...draft.settings.bankAccounts, newBankAccount.trim()] } }));
    setNewBankAccount('');
  };
  const removeBankAccount = (idx: number) => {
    updateDB((draft) => {
      const arr = [...draft.settings.bankAccounts];
      arr.splice(idx, 1);
      return { settings: { ...draft.settings, bankAccounts: arr } };
    });
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `growly-backup-${todayStr()}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup exportado.');
  };

  const importData = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result));
        const d = defaultDB();
        const hasKnown = Object.keys(d).some((k) => parsed[k] !== undefined);
        if (!hasKnown) throw new Error('formato no reconocido');
        updateDB(() => mergeDeep(defaultDB(), parsed));
        showToast('Backup importado correctamente.');
      } catch {
        showToast('El archivo no es un backup válido de Growly.');
      }
    };
    reader.readAsText(file);
  };

  const resetAll = () => {
    updateDB(() => ({ ...defaultDB(), migratedFromOld: true }));
    setResetConfirm(false);
    showToast('Todos los datos fueron eliminados.');
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">⚙️ Configuración</h1>
          <div className="page-sub">Cotizaciones, API keys, categorías y backup</div>
        </div>
      </div>

      <div className="settings-grid">
        <Card>
          <div className="module-head"><div className="module-head-title">Cotizaciones del dólar</div></div>
          <div className="fx-grid">
            <div className="fx-item"><div className="k">Oficial</div><div className="v">{db.fx.oficial ? fmtMoney(db.fx.oficial, 'ARS') : '—'}</div></div>
            <div className="fx-item"><div className="k">MEP</div><div className="v">{db.fx.mep ? fmtMoney(db.fx.mep, 'ARS') : '—'}</div></div>
          </div>
          <div className="info-note">{db.fx.updatedAt ? `Actualizado: ${new Date(db.fx.updatedAt).toLocaleString('es-AR')}` : 'Sin datos aún.'}</div>
          <div style={{ marginTop: 12 }}>
            <Button icon={<RefreshIcon />} onClick={refreshFx} disabled={fxLoading}>{fxLoading ? 'Actualizando...' : 'Actualizar cotizaciones'}</Button>
          </div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">API keys de cotizaciones</div></div>
          <div className="form-grid">
            <div className="field">
              <label>Twelve Data API Key</label>
              <input type="password" defaultValue={db.settings.twelveDataApiKey || ''} onBlur={(e) => saveApiKeys(e.target.value, db.settings.finnhubApiKey || '')} />
            </div>
            <div className="field">
              <label>Finnhub API Key</label>
              <input type="password" defaultValue={db.settings.finnhubApiKey || ''} onBlur={(e) => saveApiKeys(db.settings.twelveDataApiKey || '', e.target.value)} />
            </div>
          </div>
          <div className="info-note">Se usan como respaldo para cotizar acciones fuera de BYMA (Finnhub) o CEDEARs puntuales (Twelve Data).</div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">Mapeo de CEDEARs (para Twelve Data)</div></div>
          <div className="chip-row">
            {Object.keys(db.settings.cedearMap).length ? Object.entries(db.settings.cedearMap).map(([k, v]) => (
              <span className="chip" key={k}>{k} → {v}<button onClick={() => removeCedearMap(k)}>✕</button></span>
            )) : <span className="info-note">Sin mapeos cargados.</span>}
          </div>
          <div className="chip-add">
            <input type="text" placeholder="Ticker (ej. AAPL)" value={cedearTicker} onChange={(e) => setCedearTicker(e.target.value)} />
            <input type="text" placeholder="Símbolo Twelve Data" value={cedearSymbol} onChange={(e) => setCedearSymbol(e.target.value)} />
            <button className="btn btn-sm" onClick={addCedearMap}>Agregar</button>
          </div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">Categorías de ingresos</div></div>
          <ChipList items={db.settings.incomeCategories} onRemove={(i) => removeCategory('income', i)} />
          <div className="chip-add">
            <input type="text" placeholder="Nueva categoría" value={newIncomeCat} onChange={(e) => setNewIncomeCat(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCategory('income', newIncomeCat)} />
            <button className="btn btn-sm" onClick={() => addCategory('income', newIncomeCat)}>Agregar</button>
          </div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">Categorías de gastos</div></div>
          <ChipList items={db.settings.expenseCategories} onRemove={(i) => removeCategory('expense', i)} />
          <div className="chip-add">
            <input type="text" placeholder="Nueva categoría" value={newExpenseCat} onChange={(e) => setNewExpenseCat(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCategory('expense', newExpenseCat)} />
            <button className="btn btn-sm" onClick={() => addCategory('expense', newExpenseCat)}>Agregar</button>
          </div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">Cuentas bancarias</div></div>
          <ChipList items={db.settings.bankAccounts} onRemove={removeBankAccount} />
          <div className="chip-add">
            <input type="text" placeholder="Nombre de cuenta" value={newBankAccount} onChange={(e) => setNewBankAccount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addBankAccount()} />
            <button className="btn btn-sm" onClick={addBankAccount}>Agregar</button>
          </div>
        </Card>

        <Card>
          <div className="module-head"><div className="module-head-title">Backup</div></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn" onClick={exportData}>Exportar backup (.json)</button>
            <button className="btn" onClick={() => fileInputRef.current?.click()}>Importar backup</button>
            <input ref={fileInputRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ''; }} />
            <button className="btn btn-danger" onClick={() => setResetConfirm(true)}>Borrar todos los datos</button>
          </div>
        </Card>
      </div>

      {resetConfirm && (
        <ConfirmModal
          message="Esto borra TODOS tus datos de este navegador. No se puede deshacer. ¿Confirmás?"
          onCancel={() => setResetConfirm(false)}
          onConfirm={resetAll}
        />
      )}

      <Toast message={toastMsg} />
    </section>
  );
};
