import { fmtMoney } from '../../utils/format';

export type BarColumn = { label: string; bars: { value: number; color: string }[] };

export const BarChart: React.FC<{ cols: BarColumn[] }> = ({ cols }) => {
  let maxVal = 0;
  cols.forEach((c) => c.bars.forEach((b) => { maxVal = Math.max(maxVal, Math.abs(b.value)); }));
  if (maxVal === 0) maxVal = 1;

  return (
    <div className="barchart">
      {cols.map((c, ci) => (
        <div className="bar-col" key={ci}>
          <div className="bar-pair">
            {c.bars.map((b, bi) => {
              const h = Math.max(2, (Math.abs(b.value) / maxVal) * 180);
              return <div key={bi} className="bar" style={{ height: h, background: b.color }} title={`${c.label}: ${fmtMoney(b.value, 'USD')}`} />;
            })}
          </div>
          <div className="bar-col-label">{c.label}</div>
        </div>
      ))}
    </div>
  );
};
