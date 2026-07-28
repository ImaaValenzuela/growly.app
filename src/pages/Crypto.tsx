import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { Pct } from '../components/common/Pct';
import { Toast } from '../components/common/Toast';
import { DeleteIcon, EditIcon, PlusIcon, RefreshIcon, WarningIcon } from '../components/common/icons';
import { CryptoTxModal } from '../components/crypto/CryptoTxModal';
import { useToast } from '../hooks/useToast';
import type { CryptoTx } from '../store/StoreProvider';
import { computeCryptoPositions, fetchCryptoPrices } from '../utils/crypto';
import { fmtDate, fmtMoney, fmtNumber } from '../utils/format';

export const Crypto: React.FC = () => {
  const { db, updateDB } = useStore();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<CryptoTx | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const { toastMsg, showToast } = useToast();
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
    showToast(isEdit ? 'Cambios guardados.' : 'Operación agregada.');
  };

  const handleDelete = () => {
    if (!confirmDeleteId) return;
    updateDB((draft) => ({ crypto: draft.crypto.filter((t) => t.id !== confirmDeleteId) }));
    setConfirmDeleteId(null);
    showToast('Registro eliminado.');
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
          <WarningIcon />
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
        <ConfirmModal
          message="¿Eliminar esta operación? Esta acción no se puede deshacer."
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={handleDelete}
        />
      )}

      <Toast message={toastMsg} />
    </section>
  );
};
