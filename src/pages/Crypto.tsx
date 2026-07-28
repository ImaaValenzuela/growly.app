import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';

export const Crypto: React.FC = () => {
  const { db } = useStore();

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">🪙 Criptomonedas</h1>
          <div className="page-sub">Posiciones y operaciones cripto</div>
        </div>
      </div>

      {db.cryptoFetchFailed && (
        <div className="banner" id="cryptoBanner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 1 21h22Z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>
          <span>No se pudieron obtener precios en vivo de CoinGecko. Se muestran precios a costo promedio.</span>
        </div>
      )}

      <Card className="module-card">
        <div className="module-head">
          <div className="module-head-title">Posiciones</div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Activo</th>
                <th>Cantidad</th>
                <th>Precio Promedio</th>
                <th>Valor Actual</th>
              </tr>
            </thead>
            <tbody>
              {db.crypto.length === 0 ? (
                <tr className="empty-row">
                  <td colSpan={4}>No hay posiciones registradas.</td>
                </tr>
              ) : (
                db.crypto.map((pos, idx) => (
                  <tr key={idx}>
                    <td>{pos.asset}</td>
                    <td>{pos.quantity}</td>
                    <td>{pos.averagePrice}</td>
                    <td>{/* calculate current value here */}</td>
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
