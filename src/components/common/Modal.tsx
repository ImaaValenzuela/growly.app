import type { ReactNode } from 'react';

type ModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  confirm?: boolean;
};

export const Modal: React.FC<ModalProps> = ({ title, onClose, children, confirm }) => {
  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className={`modal-box${confirm ? ' confirm' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="6" y1="18" x2="18" y2="6" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
