import { fmtMoney } from '../../utils/format';

export type PieEntry = { label: string; value: number; color: string };

export const PieChart: React.FC<{ entries: PieEntry[] }> = ({ entries }) => {
  const filtered = entries.filter((e) => e.value > 0.005);
  if (!filtered.length) return <div className="info-note">Sin datos todavía.</div>;

  const total = filtered.reduce((a, e) => a + e.value, 0);
  const cumulative = filtered.reduce<number[]>((acc, e) => [...acc, (acc[acc.length - 1] ?? 0) + e.value], []);
  const stops = filtered.map((e, i) => {
    const start = ((cumulative[i] - e.value) / total) * 360;
    const end = (cumulative[i] / total) * 360;
    return `${e.color} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
  });
  const gradient = `conic-gradient(${stops.join(', ')})`;

  return (
    <div className="pie-wrap">
      <div className="pie-ring" style={{ background: gradient }} />
      <ul className="pie-legend">
        {filtered.map((e) => (
          <li key={e.label}>
            <span className="pie-swatch" style={{ background: e.color }} />
            {e.label}
            <span className="amt">{fmtMoney(e.value, 'USD')} ({((e.value / total) * 100).toFixed(1)}%)</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
