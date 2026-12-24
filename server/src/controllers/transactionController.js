import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeCsvCell, getMonthDateRange } from '../utils/dateUtils.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTransactionFilter(userId, query) {
  const filter = { userId };

  if (query.type) filter.type = query.type;
  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;

  if (query.month) {
    const { start, end } = getMonthDateRange(query.month);
    filter.date = { $gte: start, $lt: end };
  } else if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = query.startDate;
    if (query.endDate) {
      const endOfDay = new Date(query.endDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = endOfDay;
    }
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: safeRegex }, { notes: safeRegex }, { tags: safeRegex }];
  }

  return filter;
}

export const listTransactions = asyncHandler(async (req, res) => {
  const query = req.validated.query;
  const filter = buildTransactionFilter(req.user._id, query);

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [query.sortBy]: sortDirection, _id: sortDirection };
  const skip = (query.page - 1) * query.limit;

  const [items, total, summaryAgg] = await Promise.all([
    Transaction.find(filter)
      .populate('categoryId', 'name type color icon')
      .sort(sort)
      .skip(skip)
      .limit(query.limit),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  let filteredIncome = 0;
  let filteredExpenses = 0;
  for (const row of summaryAgg) {
    if (row._id === 'income') filteredIncome = Math.round(row.total * 100) / 100;
    if (row._id === 'expense') filteredExpenses = Math.round(row.total * 100) / 100;
  }

  res.json({
    success: true,
    data: items,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    summary: {
      income: filteredIncome,
      expenses: filteredExpenses,
      net: Math.round((filteredIncome - filteredExpenses) * 100) / 100,
    },
  });
});

export const getTransaction = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const transaction = await Transaction.findOne({ _id: id, userId: req.user._id }).populate(
    'categoryId',
    'name type color icon'
  );

  if (!transaction) {
    throw new ApiError(404, 'Transaction not found.');
  }

  res.json({ success: true, data: transaction });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const payload = req.validated.body;

  const category = await Category.findOne({
    _id: payload.categoryId,
    userId: req.user._id,
  });

  if (!category) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  if (category.type !== payload.type) {
    throw new ApiError(
      400,
      `Category "${category.name}" is for ${category.type} transactions, not ${payload.type}.`
    );
  }

  const transaction = await Transaction.create({
    ...payload,
    userId: req.user._id,
    tags: [...new Set(payload.tags.map((t) => t.toLowerCase()))],
  });

  await transaction.populate('categoryId', 'name type color icon');

  res.status(201).json({ success: true, data: transaction });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const updates = req.validated.body;

  const transaction = await Transaction.findOne({ _id: id, userId: req.user._id });
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found.');
  }

  const nextType = updates.type ?? transaction.type;
  const nextCategoryId = updates.categoryId ?? transaction.categoryId;

  const category = await Category.findOne({
    _id: nextCategoryId,
    userId: req.user._id,
  });

  if (!category) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  if (category.type !== nextType) {
    throw new ApiError(
      400,
      `Category "${category.name}" is for ${category.type} transactions, not ${nextType}.`
    );
  }

  Object.assign(transaction, updates);
  if (updates.tags) {
    transaction.tags = [...new Set(updates.tags.map((t) => t.toLowerCase()))];
  }

  await transaction.save();
  await transaction.populate('categoryId', 'name type color icon');

  res.json({ success: true, data: transaction });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const transaction = await Transaction.findOneAndDelete({
    _id: id,
    userId: req.user._id,
  });

  if (!transaction) {
    throw new ApiError(404, 'Transaction not found.');
  }

  res.json({
    success: true,
    message: 'Transaction deleted successfully.',
  });
});

export const exportTransactionsCsv = asyncHandler(async (req, res) => {
  const query = req.validated.query;
  const filter = buildTransactionFilter(req.user._id, query);

  const items = await Transaction.find(filter)
    .populate('categoryId', 'name type')
    .sort({ date: -1 })
    .limit(5000);

  const header = ['Date', 'Title', 'Type', 'Category', 'Amount', 'Payment Method', 'Tags', 'Notes'];
  const rows = items.map((tx) => {
    const json = tx.toJSON();
    return [
      new Date(json.date).toISOString().slice(0, 10),
      json.title,
      json.type,
      json.category?.name || 'Uncategorized',
      json.amount.toFixed(2),
      json.paymentMethod,
      (json.tags || []).join('; '),
      json.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [header.join(','), ...rows].join('\r\n');
  const filename = query.month ? `spendwise-${query.month}.csv` : 'spendwise-transactions.csv';

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csv);
});
