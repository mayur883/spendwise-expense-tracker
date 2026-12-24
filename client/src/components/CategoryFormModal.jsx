import { useEffect, useState } from 'react';
import { CATEGORY_COLORS } from '../utils/format.js';
import { Modal } from './Modal.jsx';

export function CategoryFormModal({ open, initialCategory = null, onSubmit, onClose }) {
  const isEdit = Boolean(initialCategory);
  const [name, setName] = useState('');
  const [type, setType] = useState('expense');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialCategory) {
      setName(initialCategory.name);
      setType(initialCategory.type);
      setColor(initialCategory.color || CATEGORY_COLORS[0]);
    } else {
      setName('');
      setType('expense');
      setColor(CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]);
    }
  }, [open, initialCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || name.trim().length < 2) {
      return setError('Category name must be at least 2 characters.');
    }

    setSubmitting(true);
    try {
      await onSubmit(
        isEdit
          ? { name: name.trim(), color }
          : { name: name.trim(), type, color }
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save category.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit Category' : 'New Category'}
      onClose={onClose}
      maxWidth={440}
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        {!isEdit ? (
          <div className="field">
            <label>Category type</label>
            <div className="segmented">
              <button
                type="button"
                className={type === 'expense' ? 'active-expense' : ''}
                onClick={() => setType('expense')}
              >
                Expense
              </button>
              <button
                type="button"
                className={type === 'income' ? 'active-income' : ''}
                onClick={() => setType('income')}
              >
                Income
              </button>
            </div>
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="cat-name">Category name</label>
          <input
            id="cat-name"
            className="input"
            placeholder="e.g. Subscriptions"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label>Color tag</label>
          <div className="color-swatches" role="radiogroup" aria-label="Category color">
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${color === hex ? 'selected' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setColor(hex)}
                aria-label={`Select color ${hex}`}
                aria-checked={color === hex}
                role="radio"
              />
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
