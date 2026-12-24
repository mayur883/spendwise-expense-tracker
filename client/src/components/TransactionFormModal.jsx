import { useEffect, useMemo, useState } from 'react';
import { PAYMENT_METHODS, toDateInputValue } from '../utils/format.js';
import { Modal } from './Modal.jsx';

export function TransactionFormModal({
  open,
  initialTransaction = null,
  categories = [],
  defaultType = 'expense',
  onSubmit,
  onClose,
}) {
  const isEdit = Boolean(initialTransaction);

  const [type, setType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(toDateInputValue());
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const matchingCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTransaction) {
      setType(initialTransaction.type);
      setTitle(initialTransaction.title || '');
      setAmount(String(initialTransaction.amount ?? ''));
      setCategoryId(initialTransaction.categoryId || initialTransaction.category?.id || '');
      setDate(toDateInputValue(initialTransaction.date));
      setPaymentMethod(initialTransaction.paymentMethod || 'Card');
      setTagsInput((initialTransaction.tags || []).join(', '));
      setNotes(initialTransaction.notes || '');
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      const firstCat = categories.find((c) => c.type === defaultType);
      setCategoryId(firstCat?.id || '');
      setDate(toDateInputValue());
      setPaymentMethod('Card');
      setTagsInput('');
      setNotes('');
    }
  }, [open, initialTransaction, defaultType, categories]);

  // Keep category aligned when switching type
  useEffect(() => {
    if (!open) return;
    if (!matchingCategories.some((c) => c.id === categoryId)) {
      setCategoryId(matchingCategories[0]?.id || '');
    }
  }, [open, type, matchingCategories, categoryId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!title.trim() || title.trim().length < 2) {
      return setError('Please enter a title (at least 2 characters).');
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return setError('Amount must be a positive number.');
    }
    if (!categoryId) {
      return setError(`Please create or select a ${type} category first.`);
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        title: title.trim(),
        amount: parsedAmount,
        categoryId,
        date,
        paymentMethod,
        notes: notes.trim(),
        tags,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit Transaction' : 'Add Transaction'}
      onClose={onClose}
      maxWidth={540}
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        <div className="field">
          <label>Transaction type</label>
          <div className="segmented" role="group" aria-label="Transaction type">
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

        <div className="form-grid">
          <div className="field">
            <label htmlFor="tx-title">Title</label>
            <input
              id="tx-title"
              className="input"
              placeholder={type === 'expense' ? 'e.g. Trader Joe’s Groceries' : 'e.g. Monthly Salary'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="tx-amount">Amount</label>
            <input
              id="tx-amount"
              className="input tabular"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="tx-category">Category</label>
            <select
              id="tx-category"
              className="select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              {matchingCategories.length === 0 ? (
                <option value="">No {type} categories</option>
              ) : (
                matchingCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tx-date">Date</label>
            <input
              id="tx-date"
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="tx-method">Payment method</label>
            <select
              id="tx-method"
              className="select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tx-tags">Tags (comma separated)</label>
            <input
              id="tx-tags"
              className="input"
              placeholder="e.g. groceries, weekly"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-notes">Notes (optional)</label>
          <textarea
            id="tx-notes"
            className="textarea"
            rows={2}
            maxLength={500}
            placeholder="Any extra context or receipt reference…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
