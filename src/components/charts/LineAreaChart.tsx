import { fmtDate, fmtMoney } from '../../utils/format';

export type LinePoint = { date: string; value: number };

export const LineAreaChart: React.FC<{ series: LinePoint[]; color?: string; height?: number }> = ({ series, color = '#409cff', height = 200 }) => {
  if (!series || series.length < 1) return <div className="info-note">Sin historial suficiente todavía.</div>;

  const width = 600;
  const padL = 55, padR = 15, padT = 15, padB = 25;
  const innerW = width - padL - padR, innerH = height - padT - padB;
  const values = series.map((s) => s.value);
  let minV = Math.min(...values), maxV = Math.max(...values);
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const x = (i: number) => (series.length === 1 ? padL + innerW / 2 : padL + (i / (series.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - ((v - minV) / (maxV - minV)) * innerH;

  const linePoints = series.map((s, i) => `${x(i)},${y(s.value)}`).join(' ');
  const areaPoints = `${linePoints} ${x(series.length - 1)},${padT + innerH} ${x(0)},${padT + innerH}`;

  const steps = 4;
  const gridLines: React.ReactNode[] = [];
  const gridLabels: React.ReactNode[] = [];
  for (let i = 0; i <= steps; i++) {
    const v = minV + (maxV - minV) * (i / steps);
    const gy = y(v);
    gridLines.push(<line key={i} className="grid-line" x1={padL} x2={width - padR} y1={gy} y2={gy} />);
    gridLabels.push(<text key={i} className="axis-label" x={4} y={gy + 3}>{fmtMoney(v, 'USD').replace('US$', 'US$ ')}</text>);
  }

  const xLabelStep = Math.max(1, Math.ceil(series.length / 6));
  const xLabels = series
    .map((s, i) => (i % xLabelStep === 0 || i === series.length - 1
      ? <text key={i} className="axis-label" x={x(i)} y={height - 6} textAnchor="middle">{fmtDate(s.date)}</text>
      : null))
    .filter(Boolean);

  const circles = series.map((s, i) => (
    <circle key={i} cx={x(i)} cy={y(s.value)} r={series.length > 40 ? 1.5 : 3} fill={color}>
      <title>{fmtDate(s.date)}: {fmtMoney(s.value, 'USD')}</title>
    </circle>
  ));

  return (
    <svg className="linechart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      {gridLines}{gridLabels}
      <polygon points={areaPoints} fill={color} opacity={0.12} />
      <polyline points={linePoints} fill="none" stroke={color} strokeWidth={2} />
      {circles}{xLabels}
    </svg>
  );
};
