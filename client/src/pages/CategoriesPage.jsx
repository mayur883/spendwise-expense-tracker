import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { CategoryFormModal } from '../components/CategoryFormModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [deletingCat, setDeletingCat] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/categories');
      setCategories(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSave = async (payload) => {
    if (editingCat) {
      await apiRequest(`/api/categories/${editingCat.id}`, { method: 'PATCH', body: payload });
      toast.success('Category updated.');
    } else {
      await apiRequest('/api/categories', { method: 'POST', body: payload });
      toast.success('Category created.');
    }
    setEditingCat(null);
    loadCategories();
  };

  const handleDelete = async () => {
    if (!deletingCat) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/api/categories/${deletingCat.id}`, { method: 'DELETE' });
      toast.success(`Category "${deletingCat.name}" deleted.`);
      setDeletingCat(null);
      loadCategories();
    } catch (err) {
      toast.error(err.message || 'Cannot delete category.');
      setDeletingCat(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  const renderSection = (title, items) => (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{items.length} categories</p>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" description="Create one to start organizing transactions." />
      ) : (
        <div className="category-grid">
          {items.map((cat) => (
            <div
              key={cat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: 'var(--surface-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: cat.color,
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {cat.transactionCount || 0} transaction(s)
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    setEditingCat(cat);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${cat.name}`}
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setDeletingCat(cat)}
                  aria-label={`Delete ${cat.name}`}
                  style={{ color: 'var(--expense)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organize your expenses and income sources with color-coded tags.</p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingCat(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} />
          <span>New Category</span>
        </button>
      </div>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      {loading && !categories.length ? (
        <div className="card skeleton" style={{ height: 220 }} />
      ) : (
        <>
          {renderSection('Expense Categories', expenseCats)}
          {renderSection('Income Categories', incomeCats)}
        </>
      )}

      <CategoryFormModal
        open={formOpen}
        initialCategory={editingCat}
        onSubmit={handleSave}
        onClose={() => {
          setFormOpen(false);
          setEditingCat(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCat)}
        title="Delete Category"
        message={
          deletingCat?.transactionCount > 0
            ? `"${deletingCat.name}" is used by ${deletingCat.transactionCount} transaction(s). The API will prevent deletion until those records are reassigned or deleted.`
            : `Delete "${deletingCat?.name}" and any budgets linked to it?`
        }
        busy={deleteBusy}
        onConfirm={handleDelete}
        onClose={() => setDeletingCat(null)}
      />
    </>
  );
}
