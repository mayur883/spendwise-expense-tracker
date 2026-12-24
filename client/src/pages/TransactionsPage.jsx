import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest, downloadCsv } from '../api/client.js';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { TransactionFormModal } from '../components/TransactionFormModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  PAYMENT_METHODS,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format.js';

export function TransactionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [month, setMonth] = useState(getCurrentMonthKey);
  const [allMonths, setAllMonths] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const buildQueryParams = useCallback(
    (includePaging = true) => {
      const params = new URLSearchParams();
      if (!allMonths && month) params.set('month', month);
      if (typeFilter) params.set('type', typeFilter);
      if (categoryFilter) params.set('categoryId', categoryFilter);
      if (methodFilter) params.set('paymentMethod', methodFilter);
      if (search) params.set('search', search);
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);
      if (includePaging) {
        params.set('page', String(page));
        params.set('limit', '12');
      }
      return params.toString();
    },
    [allMonths, month, typeFilter, categoryFilter, methodFilter, search, sortBy, sortOrder, page]
  );

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest('/api/categories');
      setCategories(res.data);
    } catch {
      // handled by main fetch error if offline
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/transactions?${buildQueryParams(true)}`);
      setTransactions(res.data);
      setPagination(res.pagination);
      setSummary(res.summary);
    } catch (err) {
      setError(err.message || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(column);
      setSortOrder(column === 'title' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleSave = async (payload) => {
    if (editingTx) {
      await apiRequest(`/api/transactions/${editingTx.id}`, { method: 'PATCH', body: payload });
      toast.success('Transaction updated.');
    } else {
      await apiRequest('/api/transactions', { method: 'POST', body: payload });
      toast.success('Transaction added.');
    }
    setEditingTx(null);
    loadTransactions();
  };

  const handleDelete = async () => {
    if (!deletingTx) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/api/transactions/${deletingTx.id}`, { method: 'DELETE' });
      toast.success('Transaction deleted.');
      setDeletingTx(null);
      loadTransactions();
    } catch (err) {
      toast.error(err.message || 'Failed to delete transaction.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      await downloadCsv(`/api/transactions/export?${buildQueryParams(false)}`);
      toast.success('CSV export downloaded.');
    } catch (err) {
      toast.error(err.message || 'Export failed.');
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setMethodFilter('');
    setPage(1);
  };

  const hasFilters = Boolean(search || typeFilter || categoryFilter || methodFilter);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">
            {pagination.total} record(s) · In:{' '}
            <strong className="tabular" style={{ color: 'var(--income)' }}>
              {formatCurrency(summary.income, currency)}
            </strong>{' '}
            · Out:{' '}
            <strong className="tabular" style={{ color: 'var(--expense)' }}>
              {formatCurrency(summary.expenses, currency)}
            </strong>{' '}
            · Net:{' '}
            <strong className="tabular">{formatCurrency(summary.net, currency)}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTx(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="card">
        <div className="table-toolbar">
          <div className="filter-group">
            <div className="search-wrap">
              <Search size={15} />
              <input
                className="input"
                type="search"
                placeholder="Search title, notes, or tag…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search transactions"
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by type"
            >
              <option value="">All types</option>
              <option value="expense">Expenses</option>
              <option value="income">Income</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto', maxWidth: 190 }}
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by payment method"
            >
              <option value="">All methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {hasFilters ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Reset
              </button>
            ) : null}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${allMonths ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setAllMonths((v) => !v);
                setPage(1);
              }}
            >
              {allMonths ? 'All Time' : 'This Month'}
            </button>

            {!allMonths ? (
              <div className="month-switcher">
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    setMonth((m) => shiftMonthKey(m, -1));
                    setPage(1);
                  }}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <span>{formatMonthLabel(month)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    setMonth((m) => shiftMonthKey(m, 1));
                    setPage(1);
                  }}
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {loading && !transactions.length ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton" style={{ height: 48 }} />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No matching transactions"
            description={
              hasFilters
                ? 'Try clearing one or more filters to broaden your results.'
                : 'Log your first expense or income transaction to get started.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setFormOpen(true)}
                >
                  <Plus size={15} /> Add Transaction
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => handleSort('title')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Transaction <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th>Category</th>
                    <th>Method</th>
                    <th className="sortable" onClick={() => handleSort('date')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Date <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th
                      className="sortable"
                      style={{ textAlign: 'right' }}
                      onClick={() => handleSort('amount')}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Amount <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <div className="tx-title-cell">
                          <span className="tx-title">{tx.title}</span>
                          {tx.notes ? <span className="tx-notes">{tx.notes}</span> : null}
                          {tx.tags?.length ? (
                            <div className="tag-row">
                              {tx.tags.map((tag) => (
                                <span key={tag} className="tag-pill">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">
                          <span
                            className="dot"
                            style={{ background: tx.category?.color || '#64748b' }}
                          />
                          {tx.category?.name || 'Uncategorized'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {tx.paymentMethod}
                      </td>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDate(tx.date)}
                      </td>
                      <td
                        className={`tabular ${
                          tx.type === 'income' ? 'amount-income' : 'amount-expense'
                        }`}
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => {
                              setEditingTx(tx);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${tx.title}`}
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => setDeletingTx(tx)}
                            aria-label={`Delete ${tx.title}`}
                            title="Delete"
                            style={{ color: 'var(--expense)' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <TransactionFormModal
        open={formOpen}
        initialTransaction={editingTx}
        categories={categories}
        onSubmit={handleSave}
        onClose={() => {
          setFormOpen(false);
          setEditingTx(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTx?.title}"? This action cannot be undone.`}
        busy={deleteBusy}
        onConfirm={handleDelete}
        onClose={() => setDeletingTx(null)}
      />
    </>
  );
}
