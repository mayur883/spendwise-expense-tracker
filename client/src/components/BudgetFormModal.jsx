import { useEffect, useState } from 'react';
import { formatMonthLabel } from '../utils/format.js';
import { Modal } from './Modal.jsx';

export function BudgetFormModal({
  open,
  month,
  expenseCategories = [],
  initialBudget = null,
  onSubmit,
  onClose,
}) {
  const isEdit = Boolean(initialBudget);
  const [categoryId, setCategoryId] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialBudget) {
      setCategoryId(initialBudget.categoryId);
      setLimit(String(initialBudget.limit));
    } else {
      setCategoryId(expenseCategories[0]?.id || '');
      setLimit('');
    }
  }, [open, initialBudget, expenseCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const parsed = Number(limit);
    if (!categoryId) return setError('Please select an expense category.');
    if (!Number.isFinite(parsed) || parsed < 1) {
      return setError('Budget limit must be at least 1.');
    }

    setSubmitting(true);
    try {
      await onSubmit({ categoryId, month, limit: parsed });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? `Update Budget (${formatMonthLabel(month)})` : `Set Monthly Budget (${formatMonthLabel(month)})`}
      onClose={onClose}
      maxWidth={440}
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="budget-category">Expense category</label>
          <select
            id="budget-category"
            className="select"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={isEdit}
            required
          >
            {expenseCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="budget-limit">Monthly spending limit</label>
          <input
            id="budget-limit"
            className="input tabular"
            type="number"
            min="1"
            step="0.01"
            placeholder="e.g. 400"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
            autoFocus
          />
          <span className="field-hint">
            You’ll receive a warning at 80% usage and an alert at 100%.
          </span>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
