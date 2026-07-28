import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { computeRebalance, type RebalanceCategory } from '../utils/rebalance';
import { fmtMoney } from '../utils/format';

const LABELS: Record<RebalanceCategory, string> = {
  crypto: 'Cripto', mining: 'Minería', stocks: 'Acciones', realEstate: 'Bienes Raíces',
  zurich: 'Zurich', savingsUsd: 'Ahorro USD', pesos: 'Pesos', otros: 'Otros',
};
const CATEGORIES = Object.keys(LABELS) as RebalanceCategory[];

export const Rebalance: React.FC = () => {
  const { db, updateDB } = useStore();
  const targets = db.rebalanceTargets;
  const reb = React.useMemo(() => computeRebalance(db), [db]);
  const sum = CATEGORIES.reduce((a, c) => a + (targets[c] || 0), 0);

  const setTarget = (cat: RebalanceCategory, value: string) => {
    const n = parseFloat(value);
    updateDB((draft) => ({ rebalanceTargets: { ...draft.rebalanceTargets, [cat]: isNaN(n) ? 0 : n } }));
  };

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">⚖️ Rebalanceo de Cartera</h1>
          <div className="page-sub">Definí tus porcentajes objetivo por categoría</div>
        </div>
      </div>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">Objetivos (%)</div></div>
        <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
          {CATEGORIES.map((cat) => (
            <div className="field" key={cat}>
              <label>{LABELS[cat]}</label>
              <input type="number" step="any" value={targets[cat] ?? 0} onChange={(e) => setTarget(cat, e.target.value)} />
            </div>
          ))}
        </div>
        <div className="info-note" style={{ marginTop: 10 }}>
          Suma actual: {sum.toFixed(1)}%{Math.abs(sum - 100) > 0.5 ? ' — debería sumar 100%.' : ' ✓'}
        </div>
      </Card>

      <Card className="module-card">
        <div className="module-head"><div className="module-head-title">Sugerencia de rebalanceo</div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Categoría</th><th>Actual</th><th>% actual</th><th>% objetivo</th><th>Sugerencia</th></tr></thead>
            <tbody>
              {reb.total <= 0 ? (
                <tr className="empty-row"><td colSpan={5}>Todavía no tenés activos cargados.</td></tr>
              ) : (
                CATEGORIES.map((cat) => {
                  const r = reb.byCategory[cat];
                  const action = Math.abs(r.diff) < 1
                    ? <span className="text-muted">—</span>
                    : r.diff > 0
                      ? <span className="text-green">Comprar {fmtMoney(r.diff, 'USD')}</span>
                      : <span className="text-red">Vender {fmtMoney(Math.abs(r.diff), 'USD')}</span>;
                  return (
                    <tr key={cat}>
                      <td>{LABELS[cat]}</td>
                      <td>{fmtMoney(r.current, 'USD')}</td>
                      <td>{r.currentPct.toFixed(1)}%</td>
                      <td>{r.targetPct.toFixed(1)}%</td>
                      <td>{action}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
};
