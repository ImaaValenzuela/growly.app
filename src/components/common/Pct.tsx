export const Pct: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null || value === undefined || isNaN(value)) return <>—</>;
  return <span className={value > 0 ? 'text-green' : value < 0 ? 'text-red' : ''}>{value > 0 ? '+' : ''}{value.toFixed(2)}%</span>;
};
