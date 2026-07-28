import React from 'react';
import { Modal } from '../common/Modal';
import { uid } from '../../utils/format';
import type { CrudField, CrudRow } from './types';

function initialValues<T extends CrudRow>(fields: CrudField<T>[], row: T | null): Record<string, string> {
  const values: Record<string, string> = {};
  fields.forEach((f) => {
    if (row) {
      const v = row[f.key];
      values[f.key] = v === null || v === undefined ? '' : String(v);
    } else if (f.default) {
      values[f.key] = String(f.default());
    } else if (f.type === 'number') {
      values[f.key] = '0';
    } else if (f.type === 'select') {
      const opts = typeof f.options === 'function' ? f.options() : f.options || [];
      values[f.key] = opts[0] ?? '';
    } else {
      values[f.key] = '';
    }
  });
  return values;
}

type CrudFormProps<T extends CrudRow> = {
  singular: string;
  fields: CrudField<T>[];
  editing: T | null;
  onClose: () => void;
  onSubmit: (obj: T, isEdit: boolean) => void;
};

export function CrudForm<T extends CrudRow>({ singular, fields, editing, onClose, onSubmit }: CrudFormProps<T>) {
  const [values, setValues] = React.useState<Record<string, string>>(() => initialValues(fields, editing));
  const [error, setError] = React.useState('');

  const setField = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    const errors: string[] = [];
    const obj: Record<string, unknown> = editing ? { ...editing } : { id: uid() };

    fields.forEach((f) => {
      const raw = values[f.key] ?? '';
      if (f.type === 'number') {
        if (raw === '' && !f.required) { obj[f.key] = f.default ? Number(f.default()) : 0; return; }
        const n = parseFloat(raw);
        if (raw === '' || isNaN(n)) {
          if (f.required) errors.push(`${f.label} es obligatorio y debe ser un número.`);
          obj[f.key] = 0;
        } else {
          obj[f.key] = n;
        }
      } else {
        if (f.required && !raw.trim()) errors.push(`${f.label} es obligatorio.`);
        obj[f.key] = f.transform ? f.transform(raw) : raw;
      }
    });

    if (errors.length) { setError(errors.join(' ')); return; }
    onSubmit(obj as T, !!editing);
  };

  return (
    <Modal title={editing ? `Editar ${singular}` : `Nuevo/a ${singular}`} onClose={onClose}>
      {error && <div className="form-error show">{error}</div>}
      <div className="form-grid">
        {fields.map((f) => {
          const val = values[f.key] ?? '';
          return (
            <div className="field" key={f.key}>
              <label>{f.label}{f.required ? ' *' : ''}</label>
              {f.type === 'select' ? (
                <select value={val} onChange={(e) => setField(f.key, e.target.value)}>
                  {(typeof f.options === 'function' ? f.options() : f.options || []).map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea value={val} placeholder={f.placeholder} onChange={(e) => setField(f.key, e.target.value)} />
              ) : (
                <input
                  type={f.type}
                  step={f.step}
                  placeholder={f.placeholder}
                  value={val}
                  onChange={(e) => setField(f.key, e.target.value)}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Guardar</button>
      </div>
    </Modal>
  );
}
