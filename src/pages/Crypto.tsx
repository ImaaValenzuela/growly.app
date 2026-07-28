import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { CryptoTxModal } from '../components/crypto/CryptoTxModal';
import type { CryptoTx } from '../store/StoreProvider';
import { computeCryptoPositions, fetchCryptoPrices } from '../utils/crypto';
import { fmtDate, fmtMoney, fmtNumber } from '../utils/format';

const RefreshIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7" /><polyline points="21,3 21,9 15,9" /></svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);
const EditIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
);
const DeleteIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3,6 5,6 21,6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>
);

const Pct: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null || value === undefined || isNaN(value)) return <>—</>;
  return <span className={value > 0 ? 'text-green' : value < 0 ? 'text-red' : ''}>{value > 0 ? '+' : ''}{value.toFixed(2)}%</span>;
};

export const Crypto: React.FC = () => {
  const { db, updateDB } = useStore();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<CryptoTx | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);
  const [pricesLoading, setPricesLoading] = React.useState(false);

  const positions = React.useMemo(
    () => computeCryptoPositions(db.crypto, db.cryptoPricesCache),
    [db.crypto, db.cryptoPricesCache]
  );
  const visiblePositions = positions.filter((p) => p.qty > 0 || p.realizedPL !== 0);

  const refreshPrices = React.useCallback(async () => {
    setPricesLoading(true);
    const { data, failed } = await fetchCryptoPrices(positions);
    updateDB(() => ({
      cryptoFetchFailed: failed,
      ...(data ? { cryptoPricesCache: data, cryptoPricesUpdatedAt: Date.now() } : {}),
    }));
    setPricesLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions]);

  React.useEffect(() => {
    if (!db.crypto.length) return;
    let cancelled = false;
    fetchCryptoPrices(positions).then(({ data, failed }) => {
      if (cancelled) return;
      updateDB(() => ({
        cryptoFetchFailed: failed,
        ...(data ? { cryptoPricesCache: data, cryptoPricesUpdatedAt: Date.now() } : {}),
      }));
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const operations = React.useMemo(
    () => [...db.crypto].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [db.crypto]
  );

  const handleSaveTx = (tx: CryptoTx) => {
    const isEdit = !!editingTx;
    updateDB((draft) => ({
      crypto: isEdit ? draft.crypto.map((t) => (t.id === tx.id ? tx : t)) : [...draft.crypto, tx],
    }));
    setFormOpen(false);
    setEditingTx(null);
    setToastMsg(isEdit ? 'Cambios guardados.' : 'Operación agregada.');
  };

  const handleDelete = () => {
    if (!confirmDeleteId) return;
    updateDB((draft) => ({ crypto: draft.crypto.filter((t) => t.id !== confirmDeleteId) }));
    setConfirmDeleteId(null);
    setToastMsg('Registro eliminado.');
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🪙 Criptomonedas</h1>
          <div className="page-sub">Posiciones y operaciones cripto</div>
        </div>
        <Button icon={<RefreshIcon />} onClick={refreshPrices} disabled={pricesLoading}>
          {pricesLoading ? 'Actualizando...' : 'Actualizar precios'}
        </Button>
      </div>

      {db.cryptoFetchFailed && db.crypto.length > 0 && (
        <div className="banner" id="cryptoBanner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 1 21h22Z" /><line x1="12" y1="9" x2="12" y2="13" /><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" /></svg>
          <span>No se pudieron obtener precios en vivo de CoinGecko. Se muestran precios a costo promedio.</span>
        </div>
      )}

      <Card className="module-card">
        <div className="module-head">
          <div className="module-head-title">Operaciones</div>
          <div className="module-tools">
            <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={() => { setEditingTx(null); setFormOpen(true); }}>
              Agregar
            </Button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th><th>Tipo</th><th>Símbolo</th><th>Cantidad</th><th>Precio</th><th>Exchange</th><th>Wallet</th><th></th>
              </tr>
            </thead>
            <tbody>
              {operations.length === 0 ? (
                <tr className="empty-row"><td colSpan={8}>Sin registros todavía.</td></tr>
              ) : (
                operations.map((t) => (
                  <tr key={t.id}>
                    <td>{fmtDate(t.date)}</td>
                    <td>{t.type}</td>
                    <td>{t.symbol}</td>
                    <td>{fmtNumber(t.quantity, 8)}</td>
                    <td>{fmtMoney(t.price, 'USD')}</td>
                    <td>{t.exchange}</td>
                    <td>{t.wallet}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" title="Editar" onClick={() => { setEditingTx(t); setFormOpen(true); }}><EditIcon /></button>
                        <button className="icon-btn danger" title="Eliminar" onClick={() => setConfirmDeleteId(t.id)}><DeleteIcon /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="module-card">
        <div className="module-head">
          <div className="module-head-title">Posiciones</div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Símbolo</th><th>Cantidad</th><th>Costo prom.</th><th>Precio actual</th><th>Valor de mercado</th><th>G/P no realizada</th><th>ROI</th><th>G/P realizada</th>
              </tr>
            </thead>
            <tbody>
              {visiblePositions.length === 0 ? (
                <tr className="empty-row"><td colSpan={8}>Sin posiciones todavía.</td></tr>
              ) : (
                visiblePositions.map((p) => (
                  <tr key={p.symbol}>
                    <td><strong>{p.symbol}</strong>{!p.isLive && p.qty > 0 && <span className="pill" style={{ marginLeft: 6 }}>costo</span>}</td>
                    <td>{fmtNumber(p.qty, 8)}</td>
                    <td>{fmtMoney(p.avgCost, 'USD')}</td>
                    <td>{fmtMoney(p.currentPrice, 'USD')}</td>
                    <td>{fmtMoney(p.marketValue, 'USD')}</td>
                    <td className={p.unrealizedPL >= 0 ? 'text-green' : 'text-red'}>{fmtMoney(p.unrealizedPL, 'USD')}</td>
                    <td><Pct value={p.roi} /></td>
                    <td className={p.realizedPL >= 0 ? 'text-green' : 'text-red'}>{fmtMoney(p.realizedPL, 'USD')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {formOpen && (
        <CryptoTxModal
          editing={editingTx}
          onClose={() => { setFormOpen(false); setEditingTx(null); }}
          onSave={handleSaveTx}
        />
      )}

      {confirmDeleteId && (
        <Modal title="Confirmar eliminación" onClose={() => setConfirmDeleteId(null)} confirm>
          <div className="confirm-text">¿Eliminar esta operación? Esta acción no se puede deshacer.</div>
          <div className="modal-actions">
            <button className="btn" onClick={() => setConfirmDeleteId(null)}>Cancelar</button>
            <button className="btn btn-danger" onClick={handleDelete}>Eliminar</button>
          </div>
        </Modal>
      )}

      {toastMsg && (
        <div className="toast-wrap">
          <div className="toast show">{toastMsg}</div>
        </div>
      )}
    </section>
  );
};
