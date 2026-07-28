import React from 'react';
import { Modal } from '../common/Modal';
import type { CryptoTx, CryptoTxType } from '../../store/StoreProvider';
import { num, todayStr, uid } from '../../utils/format';

const TX_TYPES: CryptoTxType[] = ['BUY', 'SELL', 'TRANSFER', 'STAKING', 'AIRDROP', 'FORK', 'SPLIT'];

type FormValues = {
  date: string;
  type: CryptoTxType;
  symbol: string;
  exchange: string;
  quantity: string;
  price: string;
  fee: string;
  wallet: string;
  notes: string;
};

function toFormValues(tx: CryptoTx | null): FormValues {
  if (!tx) {
    return { date: todayStr(), type: 'BUY', symbol: '', exchange: '', quantity: '', price: '0', fee: '0', wallet: '', notes: '' };
  }
  return {
    date: tx.date, type: tx.type, symbol: tx.symbol, exchange: tx.exchange,
    quantity: String(tx.quantity), price: String(tx.price), fee: String(tx.fee),
    wallet: tx.wallet, notes: tx.notes,
  };
}

type CryptoTxModalProps = {
  editing: CryptoTx | null;
  onClose: () => void;
  onSave: (tx: CryptoTx) => void;
};

export const CryptoTxModal: React.FC<CryptoTxModalProps> = ({ editing, onClose, onSave }) => {
  const [values, setValues] = React.useState<FormValues>(() => toFormValues(editing));
  const [error, setError] = React.useState('');

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    const symbol = values.symbol.toUpperCase().trim();
    const quantity = num(values.quantity);
    const errors: string[] = [];
    if (!values.date) errors.push('La fecha es obligatoria.');
    if (!symbol) errors.push('El símbolo es obligatorio.');
    if (!values.quantity.trim() || isNaN(parseFloat(values.quantity))) errors.push('La cantidad es obligatoria y debe ser un número.');

    if (errors.length) {
      setError(errors.join(' '));
      return;
    }

    onSave({
      id: editing ? editing.id : uid(),
      date: values.date,
      type: values.type,
      symbol,
      exchange: values.exchange,
      quantity,
      price: num(values.price),
      fee: num(values.fee),
      wallet: values.wallet,
      notes: values.notes,
    });
  };

  return (
    <Modal title={editing ? 'Editar Operación' : 'Nueva Operación'} onClose={onClose}>
      {error && <div className="form-error show">{error}</div>}
      <div className="form-grid">
        <div className="field">
          <label>Fecha *</label>
          <input type="date" value={values.date} onChange={(e) => setField('date', e.target.value)} />
        </div>
        <div className="field">
          <label>Tipo *</label>
          <select value={values.type} onChange={(e) => setField('type', e.target.value as CryptoTxType)}>
            {TX_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Símbolo (ej. BTC) *</label>
          <input type="text" value={values.symbol} onChange={(e) => setField('symbol', e.target.value)} placeholder="BTC" />
        </div>
        <div className="field">
          <label>Exchange</label>
          <input type="text" value={values.exchange} onChange={(e) => setField('exchange', e.target.value)} />
        </div>
        <div className="field">
          <label>Cantidad *</label>
          <input type="number" step="any" value={values.quantity} onChange={(e) => setField('quantity', e.target.value)} />
        </div>
        <div className="field">
          <label>Precio por unidad (USD)</label>
          <input type="number" step="any" value={values.price} onChange={(e) => setField('price', e.target.value)} />
        </div>
        <div className="field">
          <label>Comisión (USD)</label>
          <input type="number" step="any" value={values.fee} onChange={(e) => setField('fee', e.target.value)} />
        </div>
        <div className="field">
          <label>Wallet</label>
          <input type="text" value={values.wallet} onChange={(e) => setField('wallet', e.target.value)} />
        </div>
        <div className="field">
          <label>Notas</label>
          <textarea value={values.notes} onChange={(e) => setField('notes', e.target.value)} />
        </div>
      </div>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Guardar</button>
      </div>
    </Modal>
  );
};
