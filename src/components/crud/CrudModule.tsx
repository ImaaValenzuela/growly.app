import React from 'react';
import { Card } from '../common/Card';
import { ConfirmModal } from '../common/ConfirmModal';
import { DeleteIcon, EditIcon, PlusIcon, SearchIcon } from '../common/icons';
import { Toast } from '../common/Toast';
import { useToast } from '../../hooks/useToast';
import { CrudForm } from './CrudForm';
import type { CrudColumn, CrudField, CrudRow } from './types';

type CrudModuleProps<T extends CrudRow> = {
  title: string;
  singular: string;
  rows: T[];
  fields: CrudField<T>[];
  columns: CrudColumn<T>[];
  searchKeys: (keyof T)[];
  sortKey: keyof T;
  sortDir?: 'asc' | 'desc';
  emptyText?: string;
  filterFn?: (row: T) => boolean;
  onSave: (row: T, isEdit: boolean) => void;
  onDelete: (id: string) => void;
  deleteLabel?: string;
  headerExtra?: React.ReactNode;
};

export function CrudModule<T extends CrudRow>({
  title, singular, rows, fields, columns, searchKeys, sortKey, sortDir = 'desc',
  emptyText, filterFn, onSave, onDelete, deleteLabel, headerExtra,
}: CrudModuleProps<T>) {
  const [search, setSearch] = React.useState('');
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<T | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const { toastMsg, showToast } = useToast();

  const visibleRows = React.useMemo(() => {
    let list = filterFn ? rows.filter(filterFn) : rows;
    const s = search.toLowerCase().trim();
    if (s) {
      list = list.filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(s)));
    }
    list = [...list].sort((a, b) => {
      const c = String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? ''));
      return sortDir === 'desc' ? -c : c;
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search, filterFn, sortKey, sortDir]);

  const handleSubmit = (obj: T, isEdit: boolean) => {
    onSave(obj, isEdit);
    setFormOpen(false);
    setEditing(null);
    showToast(isEdit ? 'Cambios guardados.' : `${singular} agregado/a.`);
  };

  const handleDelete = () => {
    if (!confirmDeleteId) return;
    onDelete(confirmDeleteId);
    setConfirmDeleteId(null);
    showToast('Registro eliminado.');
  };

  return (
    <Card className="module-card">
      <div className="module-head">
        <div className="module-head-title">{title}</div>
        <div className="module-tools">
          {headerExtra}
          <div className="search-box">
            <SearchIcon />
            <input type="text" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <PlusIcon /> Agregar
          </button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => <th key={c.key}>{c.label}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr className="empty-row"><td colSpan={columns.length + 1}>{emptyText || 'Sin registros todavía.'}</td></tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => <td key={c.key}>{c.render(row)}</td>)}
                  <td>
                    <div className="row-actions">
                      <button className="icon-btn" title="Editar" onClick={() => { setEditing(row); setFormOpen(true); }}><EditIcon /></button>
                      <button className="icon-btn danger" title="Eliminar" onClick={() => setConfirmDeleteId(row.id)}><DeleteIcon /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <CrudForm
          singular={singular}
          fields={fields}
          editing={editing}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSubmit={handleSubmit}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message={deleteLabel || `¿Eliminar este registro de ${title.toLowerCase()}? Esta acción no se puede deshacer.`}
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={handleDelete}
        />
      )}

      <Toast message={toastMsg} />
    </Card>
  );
}
