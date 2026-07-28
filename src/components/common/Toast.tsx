export const Toast: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <div className="toast-wrap">
      <div className="toast show">{message}</div>
    </div>
  );
};
