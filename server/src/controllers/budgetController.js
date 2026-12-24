import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getCurrentMonthKey, getMonthDateRange } from '../utils/dateUtils.js';

export const listBudgets = asyncHandler(async (req, res) => {
  const month = req.validated?.query?.month || getCurrentMonthKey();
  const { start, end } = getMonthDateRange(month);

  const [budgets, spendAgg] = await Promise.all([
    Budget.find({ userId: req.user._id, month })
      .populate('categoryId', 'name color icon type')
      .sort({ createdAt: 1 }),
    Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          type: 'expense',
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          spent: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const spentMap = new Map(
    spendAgg.map((row) => [row._id.toString(), Math.round(row.spent * 100) / 100])
  );

  let totalBudgeted = 0;
  let totalSpent = 0;

  const items = budgets
    .filter((b) => b.categoryId) // guard against orphaned refs
    .map((b) => {
      const json = b.toJSON();
      const spent = spentMap.get(json.categoryId) || 0;
      const remaining = Math.round((json.limit - spent) * 100) / 100;
      const percentUsed = json.limit > 0 ? Math.round((spent / json.limit) * 1000) / 10 : 0;
      const status =
        percentUsed >= 100 ? 'exceeded' : percentUsed >= 80 ? 'warning' : 'on-track';

      totalBudgeted += json.limit;
      totalSpent += spent;

      return {
        ...json,
        spent,
        remaining,
        percentUsed,
        status,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);

  res.json({
    success: true,
    month,
    data: items,
    summary: {
      totalBudgeted: Math.round(totalBudgeted * 100) / 100,
      totalSpent: Math.round(totalSpent * 100) / 100,
      totalRemaining: Math.round((totalBudgeted - totalSpent) * 100) / 100,
      exceededCount: items.filter((i) => i.status === 'exceeded').length,
      warningCount: items.filter((i) => i.status === 'warning').length,
    },
  });
});

export const upsertBudget = asyncHandler(async (req, res) => {
  const { categoryId, month, limit } = req.validated.body;

  const category = await Category.findOne({ _id: categoryId, userId: req.user._id });
  if (!category) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  if (category.type !== 'expense') {
    throw new ApiError(400, 'Budgets can only be set for expense categories.');
  }

  const budget = await Budget.findOneAndUpdate(
    { userId: req.user._id, categoryId, month },
    { $set: { limit } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('categoryId', 'name color icon type');

  res.status(200).json({
    success: true,
    data: budget,
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const budget = await Budget.findOneAndDelete({ _id: id, userId: req.user._id });
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  res.json({ success: true, message: 'Budget deleted successfully.' });
});

export const copyBudgets = asyncHandler(async (req, res) => {
  const { sourceMonth, targetMonth } = req.validated.body;
  if (sourceMonth === targetMonth) {
    throw new ApiError(400, 'Source and target months must be different.');
  }

  const sourceBudgets = await Budget.find({ userId: req.user._id, month: sourceMonth });
  if (sourceBudgets.length === 0) {
    throw new ApiError(404, `No budgets found in ${sourceMonth} to copy.`);
  }

  const ops = sourceBudgets.map((item) => ({
    updateOne: {
      filter: {
        userId: req.user._id,
        categoryId: item.categoryId,
        month: targetMonth,
      },
      update: {
        $setOnInsert: {
          userId: req.user._id,
          categoryId: item.categoryId,
          month: targetMonth,
          limit: item.limit,
        },
      },
      upsert: true,
    },
  }));

  const result = await Budget.bulkWrite(ops);

  res.json({
    success: true,
    message: `Copied ${result.upsertedCount} budget(s) from ${sourceMonth} to ${targetMonth}.`,
    copiedCount: result.upsertedCount,
  });
});
