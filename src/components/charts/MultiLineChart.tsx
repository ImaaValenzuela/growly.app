export type MultiLineSeries = { label: string; color: string; dashed?: boolean; points: { x: number; value: number }[] };

export const MultiLineChart: React.FC<{ seriesList: MultiLineSeries[] }> = ({ seriesList }) => {
  const height = 230, width = 600, padL = 55, padR = 15, padT = 15, padB = 25;
  const innerW = width - padL - padR, innerH = height - padT - padB;
  const allPoints = seriesList.flatMap((s) => s.points);
  if (!allPoints.length) return <div className="info-note">Sin datos suficientes todavía.</div>;

  const xs = allPoints.map((p) => p.x), vs = allPoints.map((p) => p.value);
  const minX = Math.min(...xs);
  let maxX = Math.max(...xs);
  let minV = Math.min(...vs), maxV = Math.max(...vs);
  if (minX === maxX) maxX = minX + 1;
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const px = (v: number) => padL + ((v - minX) / (maxX - minX)) * innerW;
  const py = (v: number) => padT + innerH - ((v - minV) / (maxV - minV)) * innerH;

  const gridLines: React.ReactNode[] = [];
  const gridLabels: React.ReactNode[] = [];
  for (let i = 0; i <= 4; i++) {
    const v = minV + (maxV - minV) * (i / 4);
    const gy = py(v);
    gridLines.push(<line key={i} className="grid-line" x1={padL} x2={width - padR} y1={gy} y2={gy} />);
    gridLabels.push(<text key={i} className="axis-label" x={4} y={gy + 3}>{v.toFixed(0)}</text>);
  }

  const lines = seriesList.map((s, i) => {
    const pts = [...s.points].sort((a, b) => a.x - b.x);
    const poly = pts.map((p) => `${px(p.x)},${py(p.value)}`).join(' ');
    return <polyline key={i} points={poly} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? '5,4' : undefined} />;
  });

  return (
    <>
      <svg className="linechart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {gridLines}{gridLabels}{lines}
      </svg>
      <div className="legend-row">
        {seriesList.map((s) => (
          <span key={s.label}><span className="legend-dot" style={{ background: s.color }} />{s.label}</span>
        ))}
      </div>
    </>
  );
};
