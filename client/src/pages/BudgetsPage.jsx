import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { BudgetFormModal } from '../components/BudgetFormModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatCurrency,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format.js';

export function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [month, setMonth] = useState(getCurrentMonthKey);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState({
    totalBudgeted: 0,
    totalSpent: 0,
    totalRemaining: 0,
    exceededCount: 0,
    warningCount: 0,
  });
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudget, setDeletingBudget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [budgetRes, catRes] = await Promise.all([
        apiRequest(`/api/budgets?month=${month}`),
        apiRequest('/api/categories?type=expense'),
      ]);
      setBudgets(budgetRes.data);
      setSummary(budgetRes.summary);
      setExpenseCategories(catRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload) => {
    await apiRequest('/api/budgets', { method: 'PUT', body: payload });
    toast.success('Budget saved!');
    setEditingBudget(null);
    loadData();
  };

  const handleCopyPrevious = async () => {
    const sourceMonth = shiftMonthKey(month, -1);
    try {
      const res = await apiRequest('/api/budgets/copy', {
        method: 'POST',
        body: { sourceMonth, targetMonth: month },
      });
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(err.message || 'No budgets found to copy.');
    }
  };

  const handleDelete = async () => {
    if (!deletingBudget) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/api/budgets/${deletingBudget.id}`, { method: 'DELETE' });
      toast.success('Budget removed.');
      setDeletingBudget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove budget.');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Budgets</h1>
          <p className="page-subtitle">
            Set category limits for {formatMonthLabel(month)} and track live spending.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="month-switcher">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <span>{formatMonthLabel(month)}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleCopyPrevious}>
            <Copy size={15} />
            <span>Copy Last Month</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingBudget(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Set Budget</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <section className="kpi-grid">
        <StatCard
          label="Total Budgeted"
          value={formatCurrency(summary.totalBudgeted, currency)}
          tone="info"
          footnote={`${budgets.length} categories`}
        />
        <StatCard
          label="Spent Against Budgets"
          value={formatCurrency(summary.totalSpent, currency)}
          tone="expense"
          footnote={formatMonthLabel(month)}
        />
        <StatCard
          label="Remaining Allowance"
          value={formatCurrency(summary.totalRemaining, currency)}
          tone={summary.totalRemaining >= 0 ? 'income' : 'expense'}
          footnote={summary.totalRemaining >= 0 ? 'under total limit' : 'over total limit'}
        />
        <StatCard
          label="Alerts"
          value={`${summary.exceededCount + summary.warningCount}`}
          tone={summary.exceededCount > 0 ? 'expense' : summary.warningCount > 0 ? 'warning' : 'primary'}
          footnote={`${summary.exceededCount} exceeded · ${summary.warningCount} near limit`}
        />
      </section>

      {loading && !budgets.length ? (
        <div className="budget-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 150 }} />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={PiggyBank}
            title={`No budgets for ${formatMonthLabel(month)}`}
            description="Add a spending limit for any expense category, or copy your budgets from last month."
            action={
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyPrevious}>
                  <Copy size={14} /> Copy Last Month
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setFormOpen(true)}
                >
                  <Plus size={14} /> Set First Budget
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="budget-grid">
          {budgets.map((b) => (
            <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: b.category?.color || '#10b981',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <h2 style={{ fontSize: 15, fontWeight: 700 }}>{b.category?.name}</h2>
                    <span
                      className={`badge ${
                        b.status === 'exceeded'
                          ? 'badge-expense'
                          : b.status === 'warning'
                          ? 'badge-warning'
                          : 'badge-income'
                      }`}
                      style={{ marginTop: 4 }}
                    >
                      {b.status === 'exceeded'
                        ? 'Over Budget'
                        : b.status === 'warning'
                        ? 'Near Limit'
                        : 'On Track'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 2 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => {
                      setEditingBudget(b);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${b.category?.name} budget`}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => setDeletingBudget(b)}
                    aria-label={`Delete ${b.category?.name} budget`}
                    style={{ color: 'var(--expense)' }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 7,
                    fontSize: 13,
                  }}
                >
                  <span className="tabular" style={{ fontWeight: 700 }}>
                    {formatCurrency(b.spent, currency)} spent
                  </span>
                  <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                    {b.percentUsed}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill progress-${b.status}`}
                    style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                  paddingTop: 4,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <span className="tabular">Limit: {formatCurrency(b.limit, currency)}</span>
                <span
                  className="tabular"
                  style={{
                    color: b.remaining >= 0 ? 'var(--income)' : 'var(--expense)',
                    fontWeight: 600,
                  }}
                >
                  {b.remaining >= 0
                    ? `${formatCurrency(b.remaining, currency)} left`
                    : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <BudgetFormModal
        open={formOpen}
        month={month}
        expenseCategories={expenseCategories}
        initialBudget={editingBudget}
        onSubmit={handleSave}
        onClose={() => {
          setFormOpen(false);
          setEditingBudget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingBudget)}
        title="Remove Budget"
        message={`Remove the ${formatMonthLabel(month)} budget for "${deletingBudget?.category?.name}"?`}
        busy={deleteBusy}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onClose={() => setDeletingBudget(null)}
      />
    </>
  );
}
