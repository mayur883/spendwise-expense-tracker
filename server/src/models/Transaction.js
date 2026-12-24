import mongoose from 'mongoose';

export const PAYMENT_METHODS = ['Card', 'Cash', 'Bank Transfer', 'UPI', 'Other'];

const transactionSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ['expense', 'income'],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
      set: (value) => Math.round(Number(value) * 100) / 100,
    },
    date: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Card',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 8,
        message: 'A transaction can have at most 8 tags',
      },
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
            type: ret.categoryId.type,
            color: ret.categoryId.color,
            icon: ret.categoryId.icon,
          };
          ret.categoryId = ret.category.id;
        } else if (ret.categoryId && typeof ret.categoryId === 'object' && ret.categoryId.id) {
          ret.category = ret.categoryId;
          ret.categoryId = ret.categoryId.id;
        } else if (ret.categoryId) {
          ret.categoryId = ret.categoryId.toString();
        }
        return ret;
      },
    },
  }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, categoryId: 1, date: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
