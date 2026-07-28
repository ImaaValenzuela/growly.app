import { Modal } from './Modal';

type ConfirmModalProps = {
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ message, onCancel, onConfirm }) => {
  return (
    <Modal title="Confirmar eliminación" onClose={onCancel} confirm>
      <div className="confirm-text">{message}</div>
      <div className="modal-actions">
        <button className="btn" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-danger" onClick={onConfirm}>Eliminar</button>
      </div>
    </Modal>
  );
};
