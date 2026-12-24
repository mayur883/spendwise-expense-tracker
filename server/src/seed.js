import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { Budget } from './models/Budget.js';
import { Category } from './models/Category.js';
import { Transaction } from './models/Transaction.js';
import { User } from './models/User.js';
import { getCurrentMonthKey, shiftMonthKey } from './utils/dateUtils.js';
import { DEFAULT_CATEGORIES } from './utils/defaultCategories.js';

export const DEMO_USER = {
  name: 'Alex Morgan',
  email: 'demo@spendwise.app',
  password: 'Demo1234!',
  currency: 'USD',
  monthlyBudgetGoal: 3200,
};

function makeDate(monthKey, day) {
  const [y, m] = monthKey.split('-').map(Number);
  const clampedDay = Math.min(day, new Date(Date.UTC(y, m, 0)).getUTCDate());
  return new Date(Date.UTC(y, m - 1, clampedDay, 12, 0, 0));
}

export async function seedDemoUser({ forceReset = false } = {}) {
  let user = await User.findOne({ email: DEMO_USER.email });

  if (user && !forceReset) {
    return { user, seeded: false };
  }

  if (user && forceReset) {
    await Promise.all([
      Transaction.deleteMany({ userId: user._id }),
      Budget.deleteMany({ userId: user._id }),
      Category.deleteMany({ userId: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
  }

  const passwordHash = await bcrypt.hash(DEMO_USER.password, 12);
  user = await User.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash,
    currency: DEMO_USER.currency,
    monthlyBudgetGoal: DEMO_USER.monthlyBudgetGoal,
  });

  const categories = await Category.insertMany(
    DEFAULT_CATEGORIES.map((cat) => ({
      ...cat,
      userId: user._id,
      isDefault: true,
    }))
  );

  const byName = new Map(categories.map((c) => [`${c.type}:${c.name}`, c._id]));
  const currentMonth = getCurrentMonthKey();

  const monthOffsets = [-4, -3, -2, -1, 0];
  const txDocs = [];

  for (const offset of monthOffsets) {
    const m = shiftMonthKey(currentMonth, offset);
    const variance = (offset + 5) * 14;

    txDocs.push(
      {
        userId: user._id,
        categoryId: byName.get('income:Salary'),
        type: 'income',
        title: 'Monthly Salary Deposit',
        amount: 4850,
        date: makeDate(m, 1),
        paymentMethod: 'Bank Transfer',
        notes: 'Full-time engineering payroll',
        tags: ['payroll'],
      },
      {
        userId: user._id,
        categoryId: byName.get('income:Freelance'),
        type: 'income',
        title: offset % 2 === 0 ? 'UI Audit Consulting' : 'API Integration Sprint',
        amount: 420 + Math.abs(offset) * 75,
        date: makeDate(m, 12),
        paymentMethod: 'Bank Transfer',
        tags: ['side-project'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Housing & Rent'),
        type: 'expense',
        title: 'Apartment Rent',
        amount: 1450,
        date: makeDate(m, 2),
        paymentMethod: 'Bank Transfer',
        notes: 'Monthly lease payment',
        tags: ['fixed'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Utilities & Bills'),
        type: 'expense',
        title: 'Electricity & Fiber Internet',
        amount: 132 + (offset === -1 ? 18 : 0),
        date: makeDate(m, 6),
        paymentMethod: 'UPI',
        tags: ['utilities', 'fixed'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Groceries'),
        type: 'expense',
        title: 'Trader Joe’s Weekly Haul',
        amount: 168 + variance * 0.4,
        date: makeDate(m, 5),
        paymentMethod: 'Card',
        tags: ['groceries'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Groceries'),
        type: 'expense',
        title: 'Whole Foods Produce & Pantry',
        amount: 142 + (offset === 0 ? 54 : 0),
        date: makeDate(m, 15),
        paymentMethod: 'Card',
        tags: ['groceries'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Food & Dining'),
        type: 'expense',
        title: 'Neighborhood Ramen Bar',
        amount: 46.5,
        date: makeDate(m, 8),
        paymentMethod: 'Card',
        tags: ['dinner'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Food & Dining'),
        type: 'expense',
        title: 'Morning Coffee & Bakery',
        amount: 19.75 + (offset === 0 ? 12 : 0),
        date: makeDate(m, 11),
        paymentMethod: 'Cash',
        tags: ['coffee'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Food & Dining'),
        type: 'expense',
        title: 'Friday Team Lunch',
        amount: 64.2 + (offset === 0 ? 22 : 0),
        date: makeDate(m, 18),
        paymentMethod: 'Card',
        tags: ['lunch'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Transportation'),
        type: 'expense',
        title: 'Metro Pass & Rideshare',
        amount: 88 + Math.abs(offset) * 8,
        date: makeDate(m, 9),
        paymentMethod: 'Card',
        tags: ['commute'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Health & Fitness'),
        type: 'expense',
        title: 'Gym Membership',
        amount: 55,
        date: makeDate(m, 4),
        paymentMethod: 'Card',
        tags: ['fixed', 'fitness'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Entertainment'),
        type: 'expense',
        title: 'Streaming & Music Bundle',
        amount: 34.99,
        date: makeDate(m, 14),
        paymentMethod: 'Card',
        tags: ['subscription'],
      },
      {
        userId: user._id,
        categoryId: byName.get('expense:Shopping'),
        type: 'expense',
        title: offset === 0 ? 'Mechanical Keyboard Keycaps' : 'Home Office Supplies',
        amount: offset === 0 ? 215 : 82 + Math.abs(offset) * 14,
        date: makeDate(m, 16),
        paymentMethod: 'Card',
        tags: ['desk'],
      }
    );
  }

  // Extra dining expense in current month to show an authentic budget warning/exceeded state
  txDocs.push(
    {
      userId: user._id,
      categoryId: byName.get('expense:Food & Dining'),
      type: 'expense',
      title: 'Weekend Sushi Dinner',
      amount: 118.4,
      date: makeDate(currentMonth, 19),
      paymentMethod: 'Card',
      tags: ['dinner', 'weekend'],
    },
    {
      userId: user._id,
      categoryId: byName.get('expense:Shopping'),
      type: 'expense',
      title: 'Running Shoes Replacement',
      amount: 129.0,
      date: makeDate(currentMonth, 10),
      paymentMethod: 'UPI',
      tags: ['fitness'],
    },
    {
      userId: user._id,
      categoryId: byName.get('income:Investments'),
      type: 'income',
      title: 'Quarterly ETF Dividend',
      amount: 164.5,
      date: makeDate(currentMonth, 17),
      paymentMethod: 'Bank Transfer',
      tags: ['dividend'],
    }
  );

  await Transaction.insertMany(txDocs);

  const budgetDefs = [
    { key: 'expense:Housing & Rent', limit: 1500 },
    { key: 'expense:Groceries', limit: 420 },
    { key: 'expense:Food & Dining', limit: 250 },
    { key: 'expense:Transportation', limit: 150 },
    { key: 'expense:Utilities & Bills', limit: 180 },
    { key: 'expense:Shopping', limit: 260 },
    { key: 'expense:Entertainment', limit: 80 },
    { key: 'expense:Health & Fitness', limit: 100 },
  ];

  const budgetDocs = [];
  for (const offset of [-1, 0]) {
    const m = shiftMonthKey(currentMonth, offset);
    for (const b of budgetDefs) {
      budgetDocs.push({
        userId: user._id,
        categoryId: byName.get(b.key),
        month: m,
        limit: b.limit,
      });
    }
  }
  await Budget.insertMany(budgetDocs);

  return { user, seeded: true };
}

// Run standalone via `npm run seed`
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  (async () => {
    try {
      const info = await connectDatabase({ allowMemory: false });
      console.log(`[Seed] Connected to MongoDB (${info.uri})`);
      await seedDemoUser({ forceReset: true });
      console.log(`[Seed] Demo account ready: ${DEMO_USER.email} / ${DEMO_USER.password}`);
      await disconnectDatabase();
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Failed:', err.message);
      console.error('Make sure MONGO_URI is set in server/.env and MongoDB is running.');
      process.exit(1);
    }
  })();
}
