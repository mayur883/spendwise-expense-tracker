import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format'],
    },
    limit: {
      type: Number,
      required: [true, 'Budget limit is required'],
      min: [1, 'Budget limit must be at least 1'],
      set: (value) => Math.round(Number(value) * 100) / 100,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.categoryId && typeof ret.categoryId === 'object' && ret.categoryId._id) {
          ret.category = {
            id: ret.categoryId._id.toString(),
            name: ret.categoryId.name,
            color: ret.categoryId.color,
            icon: ret.categoryId.icon,
          };
          ret.categoryId = ret.category.id;
        } else if (ret.categoryId && typeof ret.categoryId === 'object' && ret.categoryId.id) {
          ret.category = {
            id: ret.categoryId.id,
            name: ret.categoryId.name,
            color: ret.categoryId.color,
            icon: ret.categoryId.icon,
          };
          ret.categoryId = ret.category.id;
        } else if (ret.categoryId) {
          ret.categoryId = ret.categoryId.toString();
        }
        return ret;
      },
    },
  }
);

budgetSchema.index({ userId: 1, categoryId: 1, month: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);
