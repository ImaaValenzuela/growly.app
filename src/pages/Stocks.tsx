import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { RefreshIcon, WarningIcon } from '../components/common/icons';
import { CrudModule } from '../components/crud/CrudModule';
import type { CrudColumn, CrudField } from '../components/crud/types';
import type { Dividend, StockTx } from '../store/StoreProvider';
import { computeStockPositions, fetchStockPrices } from '../utils/stocks';
import { fmtDate, fmtMoney, fmtNumber } from '../utils/format';
import { Pct } from '../components/common/Pct';

const CURRENCIES = ['USD', 'ARS', 'EUR', 'BRL', 'CHF', 'GBP'];

const stockFields: CrudField<StockTx>[] = [
  { key: 'date', label: 'Fecha', type: 'date', required: true },
  { key: 'type', label: 'Tipo', type: 'select', required: true, options: ['BUY', 'SELL'] },
  { key: 'ticker', label: 'Ticker', type: 'text', required: true, transform: (v) => v.toUpperCase().trim() },
  { key: 'market', label: 'Mercado', type: 'text', placeholder: 'BYMA', default: () => 'BYMA' },
  { key: 'instrumentType', label: 'Tipo de instrumento', type: 'select', required: true, options: ['STOCK', 'CEDEAR', 'BOND', 'LETRA', 'ON', 'FCI', 'ETF'] },
  { key: 'broker', label: 'Broker', type: 'text' },
  { key: 'quantity', label: 'Cantidad', type: 'number', required: true, step: 'any' },
  { key: 'price', label: 'Precio unitario', type: 'number', required: true, step: 'any' },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
  { key: 'fee', label: 'Comisión', type: 'number', step: 'any', default: () => 0 },
];

const stockColumns: CrudColumn<StockTx>[] = [
  { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
  { key: 'type', label: 'Tipo', render: (r) => r.type },
  { key: 'ticker', label: 'Ticker', render: (r) => r.ticker },
  { key: 'market', label: 'Mercado', render: (r) => r.market },
  { key: 'instrumentType', label: 'Instrumento', render: (r) => r.instrumentType },
  { key: 'quantity', label: 'Cantidad', render: (r) => fmtNumber(r.quantity, 4) },
  { key: 'price', label: 'Precio', render: (r) => fmtMoney(r.price, r.currency) },
  { key: 'broker', label: 'Broker', render: (r) => r.broker },
];

const dividendFields: CrudField<Dividend>[] = [
  { key: 'date', label: 'Fecha', type: 'date', required: true },
  { key: 'ticker', label: 'Ticker', type: 'text', required: true, transform: (v) => v.toUpperCase().trim() },
  { key: 'amount', label: 'Monto', type: 'number', required: true, step: 'any' },
  { key: 'currency', label: 'Moneda', type: 'select', required: true, options: CURRENCIES },
  { key: 'notes', label: 'Notas', type: 'textarea' },
];

const dividendColumns: CrudColumn<Dividend>[] = [
  { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
  { key: 'ticker', label: 'Ticker', render: (r) => r.ticker },
  { key: 'amount', label: 'Monto', render: (r) => fmtMoney(r.amount, r.currency) },
  { key: 'notes', label: 'Notas', render: (r) => r.notes },
];

export const Stocks: React.FC = () => {
  const { db, updateDB } = useStore();
  const [tab, setTab] = React.useState<'stocks' | 'dividends'>('stocks');
  const [pricesLoading, setPricesLoading] = React.useState(false);

  const positions = React.useMemo(
    () => computeStockPositions(db.stocks, db.dividends, db.stockPricesCache, db.fx, db.fxRatesUSD),
    [db.stocks, db.dividends, db.stockPricesCache, db.fx, db.fxRatesUSD]
  );
  const visiblePositions = positions.filter((p) => p.qty > 0 || p.realizedPL !== 0);

  const refreshPrices = React.useCallback(async () => {
    setPricesLoading(true);
    const { updates, failed } = await fetchStockPrices(
      positions, db.fx, db.fxRatesUSD, db.settings.twelveDataApiKey, db.settings.finnhubApiKey, db.settings.cedearMap
    );
    updateDB((draft) => ({
      stockFetchFailed: failed,
      stockPricesUpdatedAt: Date.now(),
      stockPricesCache: { ...draft.stockPricesCache, ...updates },
    }));
    setPricesLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions, db.fx, db.fxRatesUSD, db.settings.twelveDataApiKey, db.settings.finnhubApiKey, db.settings.cedearMap]);

  const handleSaveTx = (row: StockTx, isEdit: boolean) => {
    updateDB((draft) => ({ stocks: isEdit ? draft.stocks.map((t) => (t.id === row.id ? row : t)) : [...draft.stocks, row] }));
  };
  const handleDeleteTx = (id: string) => {
    updateDB((draft) => ({ stocks: draft.stocks.filter((t) => t.id !== id) }));
  };
  const handleSaveDiv = (row: Dividend, isEdit: boolean) => {
    updateDB((draft) => ({ dividends: isEdit ? draft.dividends.map((d) => (d.id === row.id ? row : d)) : [...draft.dividends, row] }));
  };
  const handleDeleteDiv = (id: string) => {
    updateDB((draft) => ({ dividends: draft.dividends.filter((d) => d.id !== id) }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">📈 Acciones / CEDEARs</h1>
          <div className="page-sub">Posiciones, operaciones y dividendos</div>
        </div>
        <Button icon={<RefreshIcon />} onClick={refreshPrices} disabled={pricesLoading}>
          {pricesLoading ? 'Actualizando...' : 'Actualizar precios'}
        </Button>
      </div>

      {db.stockFetchFailed && (
        <div className="banner">
          <WarningIcon />
          <span>Algunas cotizaciones en vivo no estuvieron disponibles (BYMA/Twelve Data/Finnhub). Se usa el costo promedio como referencia.</span>
        </div>
      )}

      <div className="seg" style={{ marginBottom: 16 }}>
        <button className={tab === 'stocks' ? 'active' : ''} onClick={() => setTab('stocks')}>Operaciones</button>
        <button className={tab === 'dividends' ? 'active' : ''} onClick={() => setTab('dividends')}>Dividendos</button>
      </div>

      {tab === 'stocks' ? (
        <CrudModule
          title="Operaciones"
          singular="Operación"
          rows={db.stocks}
          fields={stockFields}
          columns={stockColumns}
          searchKeys={['ticker', 'broker', 'market']}
          sortKey="date"
          sortDir="desc"
          onSave={handleSaveTx}
          onDelete={handleDeleteTx}
        />
      ) : (
        <CrudModule
          title="Dividendos cobrados"
          singular="Dividendo"
          rows={db.dividends}
          fields={dividendFields}
          columns={dividendColumns}
          searchKeys={['ticker', 'notes']}
          sortKey="date"
          sortDir="desc"
          onSave={handleSaveDiv}
          onDelete={handleDeleteDiv}
        />
      )}

      <Card className="module-card">
        <div className="module-head">
          <div className="module-head-title">Posiciones</div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Ticker</th><th>Mercado</th><th>Cantidad</th><th>Costo prom.</th><th>Precio actual</th><th>Valor mercado</th><th>G/P / Div. Yield</th></tr>
            </thead>
            <tbody>
              {visiblePositions.length === 0 ? (
                <tr className="empty-row"><td colSpan={7}>Sin posiciones todavía.</td></tr>
              ) : (
                visiblePositions.map((p) => (
                  <tr key={p.key}>
                    <td><strong>{p.ticker}</strong></td>
                    <td>{p.market}</td>
                    <td>{fmtNumber(p.qty, 4)}</td>
                    <td>{fmtMoney(p.avgCost, p.currency)}</td>
                    <td>{fmtMoney(p.currentPrice, p.currency)} <span className="pill">{p.priceSource}</span></td>
                    <td>{fmtMoney(p.marketValue, p.currency)}</td>
                    <td>
                      {p.priceSource === 'costo' ? (
                        <>Div. yield 12m: {p.dividendYield !== null ? `${p.dividendYield.toFixed(2)}%` : '—'}</>
                      ) : (
                        <><span className={p.unrealizedPL >= 0 ? 'text-green' : 'text-red'}>{fmtMoney(p.unrealizedPL, p.currency)}</span> (<Pct value={p.roi} />)</>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
};
