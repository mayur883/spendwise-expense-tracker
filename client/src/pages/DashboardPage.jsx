import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { CategoryDonutChart, MonthlyTrendChart } from '../components/Charts.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { TransactionFormModal } from '../components/TransactionFormModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format.js';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [month, setMonth] = useState(getCurrentMonthKey);
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, categoriesRes] = await Promise.all([
        apiRequest(`/api/analytics/dashboard?month=${month}`),
        apiRequest('/api/categories'),
      ]);
      setAnalytics(analyticsRes.data);
      setCategories(categoriesRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddTransaction = async (payload) => {
    await apiRequest('/api/transactions', { method: 'POST', body: payload });
    toast.success('Transaction added!');
    loadData();
  };

  const overview = analytics?.overview;
  const formatPct = (val) => `${val > 0 ? '+' : ''}${val}%`;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Overview</h1>
          <p className="page-subtitle">
            Summary for {formatMonthLabel(month)} · {overview?.transactionCount ?? 0} transaction(s)
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="month-switcher" role="group" aria-label="Select month">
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

          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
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

      {loading && !analytics ? (
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 118 }} />
          ))}
        </div>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Monthly summary metrics">
            <StatCard
              label="Total Income"
              value={formatCurrency(overview?.income ?? 0, currency)}
              icon={TrendingUp}
              tone="income"
              badge={
                <span className="badge badge-income tabular">
                  {formatPct(overview?.incomeChangePct ?? 0)}
                </span>
              }
              footnote="vs last month"
            />
            <StatCard
              label="Total Expenses"
              value={formatCurrency(overview?.expenses ?? 0, currency)}
              icon={TrendingDown}
              tone="expense"
              badge={
                <span
                  className={`badge ${
                    (overview?.expenseChangePct ?? 0) > 0 ? 'badge-expense' : 'badge-income'
                  } tabular`}
                >
                  {formatPct(overview?.expenseChangePct ?? 0)}
                </span>
              }
              footnote="vs last month"
            />
            <StatCard
              label="Net Cashflow"
              value={formatCurrency(overview?.net ?? 0, currency)}
              icon={Wallet}
              tone={(overview?.net ?? 0) >= 0 ? 'primary' : 'expense'}
              badge={
                <span
                  className={`badge ${
                    (overview?.savingsRate ?? 0) >= 0 ? 'badge-income' : 'badge-expense'
                  } tabular`}
                >
                  {overview?.savingsRate ?? 0}% saved
                </span>
              }
              footnote="of income"
            />
            <StatCard
              label="Monthly Goal Usage"
              value={`${overview?.overallGoalPercent ?? 0}%`}
              icon={AlertTriangle}
              tone={
                (overview?.overallGoalPercent ?? 0) >= 100
                  ? 'expense'
                  : (overview?.overallGoalPercent ?? 0) >= 80
                  ? 'warning'
                  : 'info'
              }
              footnote={`of ${formatCurrency(overview?.monthlyBudgetGoal ?? 0, currency)} target`}
            />
          </section>

          <section className="dashboard-charts">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Income vs. Expenses</h2>
                  <p className="card-subtitle">6-month cashflow history</p>
                </div>
              </div>
              <MonthlyTrendChart data={analytics?.monthlyTrend || []} currency={currency} />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Spending by Category</h2>
                  <p className="card-subtitle">{formatMonthLabel(month)}</p>
                </div>
                <Link to="/transactions" className="btn btn-ghost btn-sm">
                  Details <ArrowRight size={14} />
                </Link>
              </div>
              <CategoryDonutChart
                items={analytics?.categoryBreakdown || []}
                currency={currency}
              />
            </div>
          </section>

          <section className="dashboard-lower">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Recent Transactions</h2>
                  <p className="card-subtitle">Latest activity in {formatMonthLabel(month)}</p>
                </div>
                <Link to="/transactions" className="btn btn-secondary btn-sm">
                  View all
                </Link>
              </div>

              {analytics?.recentTransactions?.length ? (
                <div className="table-scroll">
                  <table className="data-table" style={{ minWidth: 460 }}>
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.recentTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td>
                            <div className="tx-title">{tx.title}</div>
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
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={Wallet}
                  title="No transactions this month"
                  description="Add an expense or income record to see your cashflow metrics come alive."
                  action={
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setModalOpen(true)}
                    >
                      <Plus size={15} /> Add first transaction
                    </button>
                  }
                />
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Budget Watchlist</h2>
                  <p className="card-subtitle">Top utilized limits this month</p>
                </div>
                <Link to="/budgets" className="btn btn-secondary btn-sm">
                  Manage
                </Link>
              </div>

              {analytics?.budgetAlerts?.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {analytics.budgetAlerts.map((b) => (
                    <div key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="dot" style={{ background: b.color }} />
                          <strong style={{ fontSize: 13.5 }}>{b.categoryName}</strong>
                          {b.status !== 'on-track' ? (
                            <span
                              className={`badge ${
                                b.status === 'exceeded' ? 'badge-expense' : 'badge-warning'
                              }`}
                            >
                              {b.status === 'exceeded' ? 'Over' : 'Near limit'}
                            </span>
                          ) : null}
                        </div>
                        <span className="tabular" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {formatCurrency(b.spent, currency)} / {formatCurrency(b.limit, currency)}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill progress-${b.status}`}
                          style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={AlertTriangle}
                  title="No budgets configured"
                  description="Set spending limits per category to receive proactive alerts."
                  action={
                    <Link to="/budgets" className="btn btn-secondary btn-sm">
                      Configure budgets
                    </Link>
                  }
                />
              )}
            </div>
          </section>
        </>
      )}

      <TransactionFormModal
        open={modalOpen}
        categories={categories}
        onSubmit={handleAddTransaction}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
