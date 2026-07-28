export type CalendarCell = { empty?: boolean; label?: string; value?: string };

export const CalendarGrid: React.FC<{ cells: CalendarCell[]; monthsMode?: boolean }> = ({ cells, monthsMode }) => {
  return (
    <div className={`cal-grid${monthsMode ? ' months' : ''}`}>
      {cells.map((c, i) => (
        c.empty ? <div className="cal-cell empty" key={i} /> : (
          <div className="cal-cell" key={i}>
            <div className="d">{c.label}</div>
            <div className="v">{c.value}</div>
          </div>
        )
      ))}
    </div>
  );
};
