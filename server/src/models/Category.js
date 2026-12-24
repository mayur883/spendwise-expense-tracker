import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [40, 'Category name cannot exceed 40 characters'],
    },
    type: {
      type: String,
      enum: ['expense', 'income'],
      required: true,
    },
    color: {
      type: String,
      default: '#10b981',
      match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a valid 6-digit hex code'],
    },
    icon: {
      type: String,
      default: 'tag',
      trim: true,
      maxlength: 30,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate category names of the same type for a single user (case-insensitive via collation in controller or lowercase index)
categorySchema.index({ userId: 1, name: 1, type: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const Category = mongoose.model('Category', categorySchema);
