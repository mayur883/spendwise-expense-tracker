import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCategories = asyncHandler(async (req, res) => {
  const { type } = req.validated?.query || {};
  const filter = { userId: req.user._id };
  if (type) filter.type = type;

  const [categories, usageStats] = await Promise.all([
    Category.find(filter).sort({ type: 1, name: 1 }),
    Transaction.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(usageStats.map((item) => [item._id.toString(), item.count]));

  const data = categories.map((cat) => ({
    ...cat.toJSON(),
    transactionCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.json({ success: true, data });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, type, color, icon } = req.validated.body;

  const duplicate = await Category.findOne({
    userId: req.user._id,
    name,
    type,
  }).collation({ locale: 'en', strength: 2 });

  if (duplicate) {
    throw new ApiError(409, `A ${type} category named "${name}" already exists.`);
  }

  const category = await Category.create({
    userId: req.user._id,
    name,
    type,
    color,
    icon,
    isDefault: false,
  });

  res.status(201).json({
    success: true,
    data: { ...category.toJSON(), transactionCount: 0 },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const updates = req.validated.body;

  const category = await Category.findOne({ _id: id, userId: req.user._id });
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  if (updates.name && updates.name.toLowerCase() !== category.name.toLowerCase()) {
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      userId: req.user._id,
      type: category.type,
      name: updates.name,
    }).collation({ locale: 'en', strength: 2 });

    if (duplicate) {
      throw new ApiError(409, `A ${category.type} category named "${updates.name}" already exists.`);
    }
  }

  Object.assign(category, updates);
  await category.save();

  res.json({ success: true, data: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;

  const category = await Category.findOne({ _id: id, userId: req.user._id });
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const txCount = await Transaction.countDocuments({
    userId: req.user._id,
    categoryId: category._id,
  });

  if (txCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${category.name}" because ${txCount} transaction(s) reference it. Reassign or delete those transactions first.`
    );
  }

  await Promise.all([
    Budget.deleteMany({ userId: req.user._id, categoryId: category._id }),
    category.deleteOne(),
  ]);

  res.json({
    success: true,
    message: `Category "${category.name}" deleted.`,
  });
});
