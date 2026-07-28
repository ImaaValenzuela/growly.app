import React from 'react';
import { useStore } from '../store/StoreProvider';
import { Card } from '../components/common/Card';
import { computeCalendarEvents, daysUntilLabel } from '../utils/calendarEvents';
import { fmtDate } from '../utils/format';

export const Calendar: React.FC = () => {
  const { db } = useStore();
  const events = React.useMemo(() => computeCalendarEvents(db), [db]);

  return (
    <section className="section active">
      <div className="topbar">
        <div>
          <h1 className="page-title">📅 Calendario Financiero</h1>
          <div className="page-sub">Próximos vencimientos, metas, alquileres y aportes</div>
        </div>
      </div>

      <Card className="module-card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Evento</th><th>Detalle</th><th>Monto</th><th>Estado</th></tr></thead>
            <tbody>
              {events.length === 0 ? (
                <tr className="empty-row"><td colSpan={5}>Sin eventos próximos.</td></tr>
              ) : (
                events.map((e, i) => (
                  <tr key={i}>
                    <td>{fmtDate(e.date)}</td>
                    <td>{e.event}</td>
                    <td>{e.detail}</td>
                    <td>{e.amount}</td>
                    <td>{daysUntilLabel(e.date)}</td>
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
