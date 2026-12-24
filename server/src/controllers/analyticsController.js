import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getCurrentMonthKey,
  getMonthDateRange,
  getMonthSequence,
  shiftMonthKey,
} from '../utils/dateUtils.js';

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const month = req.validated?.query?.month || getCurrentMonthKey();
  const prevMonth = shiftMonthKey(month, -1);

  const { start: currentStart, end: currentEnd } = getMonthDateRange(month);
  const { start: prevStart, end: prevEnd } = getMonthDateRange(prevMonth);

  const trendMonths = getMonthSequence(month, 6);
  const { start: trendStart } = getMonthDateRange(trendMonths[0]);

  const userId = req.user._id;

  const [
    currentTotalsAgg,
    prevTotalsAgg,
    categoryBreakdownAgg,
    monthlyTrendAgg,
    paymentBreakdownAgg,
    recentTransactions,
    monthBudgets,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId, date: { $gte: currentStart, $lt: currentEnd } } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { userId, date: { $gte: prevStart, $lt: prevEnd } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId,
          type: 'expense',
          date: { $gte: currentStart, $lt: currentEnd },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { userId, date: { $gte: trendStart, $lt: currentEnd } } },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId,
          type: 'expense',
          date: { $gte: currentStart, $lt: currentEnd },
        },
      },
      {
        $group: {
          _id: '$paymentMethod',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Transaction.find({ userId, date: { $gte: currentStart, $lt: currentEnd } })
      .populate('categoryId', 'name color icon type')
      .sort({ date: -1, createdAt: -1 })
      .limit(6),
    Budget.find({ userId, month }).populate('categoryId', 'name color icon'),
  ]);

  const toTotals = (rows) => {
    let income = 0;
    let expenses = 0;
    let transactionCount = 0;
    for (const r of rows) {
      if (r._id === 'income') income = roundMoney(r.total);
      if (r._id === 'expense') expenses = roundMoney(r.total);
      transactionCount += r.count || 0;
    }
    return {
      income,
      expenses,
      net: roundMoney(income - expenses),
      savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 1000) / 10 : 0,
      transactionCount,
    };
  };

  const current = toTotals(currentTotalsAgg);
  const previous = toTotals(prevTotalsAgg);

  const pctChange = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 1000) / 10;
  };

  const categoryBreakdown = categoryBreakdownAgg.map((row) => ({
    categoryId: row._id?.toString(),
    name: row.category?.name || 'Uncategorized',
    color: row.category?.color || '#64748b',
    icon: row.category?.icon || 'tag',
    total: roundMoney(row.total),
    count: row.count,
    percentage:
      current.expenses > 0 ? Math.round((row.total / current.expenses) * 1000) / 10 : 0,
  }));

  const spentByCat = new Map(categoryBreakdown.map((c) => [c.categoryId, c.total]));
  const budgetAlerts = monthBudgets
    .filter((b) => b.categoryId)
    .map((b) => {
      const json = b.toJSON();
      const spent = spentByCat.get(json.categoryId) || 0;
      const percentUsed = json.limit > 0 ? Math.round((spent / json.limit) * 1000) / 10 : 0;
      return {
        id: json.id,
        categoryId: json.categoryId,
        categoryName: json.category?.name || 'Category',
        color: json.category?.color || '#10b981',
        limit: json.limit,
        spent,
        percentUsed,
        status: percentUsed >= 100 ? 'exceeded' : percentUsed >= 80 ? 'warning' : 'on-track',
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed)
    .slice(0, 5);

  const trendMap = new Map(
    trendMonths.map((m) => [m, { month: m, income: 0, expenses: 0, net: 0 }])
  );
  for (const row of monthlyTrendAgg) {
    const entry = trendMap.get(row._id.month);
    if (!entry) continue;
    if (row._id.type === 'income') entry.income = roundMoney(row.total);
    if (row._id.type === 'expense') entry.expenses = roundMoney(row.total);
    entry.net = roundMoney(entry.income - entry.expenses);
  }

  const monthlyBudgetGoal = req.user.monthlyBudgetGoal || 0;
  const overallGoalPercent =
    monthlyBudgetGoal > 0 ? Math.round((current.expenses / monthlyBudgetGoal) * 1000) / 10 : 0;

  res.json({
    success: true,
    month,
    data: {
      overview: {
        ...current,
        incomeChangePct: pctChange(current.income, previous.income),
        expenseChangePct: pctChange(current.expenses, previous.expenses),
        monthlyBudgetGoal,
        overallGoalPercent,
      },
      categoryBreakdown,
      monthlyTrend: Array.from(trendMap.values()),
      paymentBreakdown: paymentBreakdownAgg.map((row) => ({
        method: row._id || 'Other',
        total: roundMoney(row.total),
        count: row.count,
      })),
      budgetAlerts,
      recentTransactions,
    },
  });
});
