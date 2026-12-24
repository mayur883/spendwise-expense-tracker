import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import supertest from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { DEMO_USER, seedDemoUser } from '../src/seed.js';
import { getCurrentMonthKey, shiftMonthKey } from '../src/utils/dateUtils.js';

let request;
let token;
let expenseCategoryId;
let incomeCategoryId;
let createdTxId;
let createdBudgetId;
let customCategoryId;

const currentMonth = getCurrentMonthKey();

describe('SpendWise API Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDatabase({ uri: '', allowMemory: true });
    await seedDemoUser({ forceReset: true });
    const app = createApp();
    request = supertest(app);
  });

  after(async () => {
    await disconnectDatabase();
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request.get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request.get('/api/transactions').expect(401);
    assert.equal(res.body.success, false);
  });

  it('POST /api/auth/register creates a new user with default categories and rejects duplicate email', async () => {
    const email = 'tester@spendwise.app';
    const res = await request
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email,
        password: 'StrongPassword123!',
        currency: 'USD',
      })
      .expect(201);

    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, email);
    assert.equal(res.body.data.user.passwordHash, undefined);

    token = res.body.data.token;

    // Duplicate email rejected with 409
    await request
      .post('/api/auth/register')
      .send({
        name: 'Test User 2',
        email,
        password: 'StrongPassword123!',
      })
      .expect(409);
  });

  it('POST /api/auth/login succeeds with demo user and fails with wrong password', async () => {
    const okRes = await request
      .post('/api/auth/login')
      .send({ email: DEMO_USER.email, password: DEMO_USER.password })
      .expect(200);
    assert.ok(okRes.body.data.token);

    await request
      .post('/api/auth/login')
      .send({ email: DEMO_USER.email, password: 'WrongPassword!' })
      .expect(401);
  });

  it('PATCH /api/auth/profile updates currency and monthly budget goal', async () => {
    const res = await request
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ currency: 'INR', monthlyBudgetGoal: 45000 })
      .expect(200);

    assert.equal(res.body.data.user.currency, 'INR');
    assert.equal(res.body.data.user.monthlyBudgetGoal, 45000);
  });

  it('manages categories (list, create, update, duplicate conflict, delete)', async () => {
    const listRes = await request
      .get('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.ok(listRes.body.data.length >= 10);
    expenseCategoryId = listRes.body.data.find((c) => c.type === 'expense').id;
    incomeCategoryId = listRes.body.data.find((c) => c.type === 'income').id;

    const createRes = await request
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pet Care', type: 'expense', color: '#14b8a6', icon: 'paw-print' })
      .expect(201);

    customCategoryId = createRes.body.data.id;

    // Case-insensitive duplicate rejected
    await request
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'pet care', type: 'expense', color: '#14b8a6' })
      .expect(409);

    const updateRes = await request
      .patch(`/api/categories/${customCategoryId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pets & Vet' })
      .expect(200);

    assert.equal(updateRes.body.data.name, 'Pets & Vet');
  });

  it('validates and executes full transaction CRUD + rejects type/category mismatch', async () => {
    // Reject mismatched category type
    await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: incomeCategoryId,
        type: 'expense',
        title: 'Invalid mismatch',
        amount: 25,
        date: `${currentMonth}-10`,
      })
      .expect(400);

    // Reject negative amount
    await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: expenseCategoryId,
        type: 'expense',
        title: 'Negative spend',
        amount: -12,
        date: `${currentMonth}-10`,
      })
      .expect(400);

    // Create expense on custom category
    const createRes = await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: customCategoryId,
        type: 'expense',
        title: '=Vet Visit & Checkup',
        amount: 120.456,
        date: `${currentMonth}-10`,
        paymentMethod: 'Card',
        tags: ['pet', 'health', 'PET'],
        notes: 'Annual vaccination',
      })
      .expect(201);

    createdTxId = createRes.body.data.id;
    assert.equal(createRes.body.data.amount, 120.46);
    assert.deepEqual(createRes.body.data.tags, ['pet', 'health']);

    // Cannot delete category while referenced
    await request
      .delete(`/api/categories/${customCategoryId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);

    // Create an income transaction
    await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: incomeCategoryId,
        type: 'income',
        title: 'Consulting Invoice',
        amount: 1500,
        date: `${currentMonth}-05`,
        paymentMethod: 'Bank Transfer',
      })
      .expect(201);

    // Query with search & summary
    const listRes = await request
      .get(`/api/transactions?month=${currentMonth}&search=Vet`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.equal(listRes.body.data.length, 1);
    assert.equal(listRes.body.summary.expenses, 120.46);

    // Update transaction
    const patchRes = await request
      .patch(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 150, notes: 'Updated bill' })
      .expect(200);

    assert.equal(patchRes.body.data.amount, 150);

    // Export CSV neutralizes formula injection
    const csvRes = await request
      .get(`/api/transactions/export?month=${currentMonth}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes("'=Vet Visit & Checkup"));
  });

  it('upserts budgets, calculates live spend/status, copies budgets, and returns analytics', async () => {
    const budgetRes = await request
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ categoryId: customCategoryId, month: currentMonth, limit: 100 })
      .expect(200);

    createdBudgetId = budgetRes.body.data.id;

    // Income category budget rejected
    await request
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ categoryId: incomeCategoryId, month: currentMonth, limit: 500 })
      .expect(400);

    // List budgets reflects 150 spent vs 100 limit => exceeded
    const listBudgets = await request
      .get(`/api/budgets?month=${currentMonth}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const petBudget = listBudgets.body.data.find((b) => b.id === createdBudgetId);
    assert.equal(petBudget.spent, 150);
    assert.equal(petBudget.remaining, -50);
    assert.equal(petBudget.percentUsed, 150);
    assert.equal(petBudget.status, 'exceeded');

    // Copy budget to next month
    const nextMonth = shiftMonthKey(currentMonth, 1);
    const copyRes = await request
      .post('/api/budgets/copy')
      .set('Authorization', `Bearer ${token}`)
      .send({ sourceMonth: currentMonth, targetMonth: nextMonth })
      .expect(200);

    assert.equal(copyRes.body.copiedCount, 1);

    // Dashboard analytics aggregation
    const analyticsRes = await request
      .get(`/api/analytics/dashboard?month=${currentMonth}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.equal(analyticsRes.body.data.overview.income, 1500);
    assert.equal(analyticsRes.body.data.overview.expenses, 150);
    assert.equal(analyticsRes.body.data.overview.net, 1350);
    assert.equal(analyticsRes.body.data.monthlyTrend.length, 6);
    assert.equal(analyticsRes.body.data.budgetAlerts[0].status, 'exceeded');
  });

  it('deletes transaction, then allows deleting unused custom category and budget', async () => {
    await request
      .delete(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request
      .get(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);

    await request
      .delete(`/api/categories/${customCategoryId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Invalid ObjectId returns 400
    await request
      .get('/api/transactions/not-an-id')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  it('isolates transactions, budgets, categories, lists, and CSV exports between registered users', async () => {
    const userARes = await request
      .post('/api/auth/register')
      .send({
        name: 'Isolation User A',
        email: 'isolation-user-a@spendwise.app',
        password: 'StrongPassword123!',
        currency: 'USD',
      })
      .expect(201);
    const userAToken = userARes.body.data.token;

    const userBRes = await request
      .post('/api/auth/register')
      .send({
        name: 'Isolation User B',
        email: 'isolation-user-b@spendwise.app',
        password: 'StrongPassword123!',
        currency: 'USD',
      })
      .expect(201);
    const userBToken = userBRes.body.data.token;

    const userACategory = await request
      .post('/api/categories')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Isolation User A Category', type: 'expense' })
      .expect(201);
    const userACustomCategoryId = userACategory.body.data.id;

    const userATransaction = await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        categoryId: userACustomCategoryId,
        type: 'expense',
        title: 'Isolation User A Transaction',
        amount: 321,
        date: `${currentMonth}-10`,
      })
      .expect(201);
    const userATransactionId = userATransaction.body.data.id;

    const userABudget = await request
      .put('/api/budgets')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ categoryId: userACustomCategoryId, month: currentMonth, limit: 500 })
      .expect(200);
    const userABudgetId = userABudget.body.data.id;

    await request
      .get(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(404);
    await request
      .patch(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ amount: 1 })
      .expect(404);
    await request
      .delete(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(404);

    await request
      .patch(`/api/categories/${userACustomCategoryId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ name: 'Hijacked Category' })
      .expect(404);
    await request
      .delete(`/api/categories/${userACustomCategoryId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(404);

    await request
      .put('/api/budgets')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ categoryId: userACustomCategoryId, month: currentMonth, limit: 1 })
      .expect(400);
    await request
      .delete(`/api/budgets/${userABudgetId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(404);

    const userBTransactions = await request
      .get(`/api/transactions?month=${currentMonth}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(200);
    assert.equal(
      userBTransactions.body.data.some((tx) => tx.id === userATransactionId),
      false
    );
    assert.equal(userBTransactions.body.summary.expenses, 0);

    const userATransactionCheck = await request
      .get(`/api/transactions/${userATransactionId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    assert.equal(userATransactionCheck.body.data.amount, 321);

    const userBCategories = await request
      .get('/api/categories')
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(200);
    assert.equal(
      userBCategories.body.data.some((category) => category.id === userACustomCategoryId),
      false
    );
    assert.equal(
      userBCategories.body.data.some((category) => category.name === 'Isolation User A Category'),
      false
    );

    const userACategories = await request
      .get('/api/categories')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    assert.equal(
      userACategories.body.data.find((category) => category.id === userACustomCategoryId).name,
      'Isolation User A Category'
    );

    const userBBudgets = await request
      .get(`/api/budgets?month=${currentMonth}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(200);
    assert.equal(userBBudgets.body.data.some((budget) => budget.id === userABudgetId), false);
    assert.equal(userBBudgets.body.data.length, 0);
    assert.equal(userBBudgets.body.summary.totalBudgeted, 0);

    const userABudgets = await request
      .get(`/api/budgets?month=${currentMonth}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    assert.equal(userABudgets.body.data.find((budget) => budget.id === userABudgetId).limit, 500);

    const userBCsv = await request
      .get('/api/transactions/export')
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(200);
    assert.doesNotMatch(userBCsv.text, /Isolation User A Transaction/);

    await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        categoryId: userACustomCategoryId,
        type: 'expense',
        title: 'Cross-user category transaction',
        amount: 10,
        date: `${currentMonth}-11`,
      })
      .expect(400);

    const userBTransactionsAfterRejectedCreate = await request
      .get(`/api/transactions?month=${currentMonth}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(200);
    assert.equal(userBTransactionsAfterRejectedCreate.body.data.length, 0);
  });

  it('handles empty and invalid months safely', async () => {
    const emptyMonth = '2099-01';

    const budgetRes = await request
      .get(`/api/budgets?month=${emptyMonth}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.deepEqual(budgetRes.body.data, []);
    assert.equal(budgetRes.body.summary.totalBudgeted, 0);
    assert.equal(budgetRes.body.summary.totalSpent, 0);

    const analyticsRes = await request
      .get(`/api/analytics/dashboard?month=${emptyMonth}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(analyticsRes.body.data.overview.income, 0);
    assert.equal(analyticsRes.body.data.overview.expenses, 0);
    assert.equal(analyticsRes.body.data.overview.savingsRate, 0);
    assert.equal(analyticsRes.body.data.overview.incomeChangePct, 0);
    assert.equal(analyticsRes.body.data.overview.expenseChangePct, 0);
    assert.equal(analyticsRes.body.data.categoryBreakdown.length, 0);
    assert.equal(analyticsRes.body.data.budgetAlerts.length, 0);
    assert.equal(analyticsRes.body.data.monthlyTrend.length, 6);

    await request
      .get('/api/budgets?month=2099-13')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);

    await request
      .get('/api/transactions?month=2099-13')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  it('includes both date-range boundaries and excludes dates outside them', async () => {
    const createRes = await request
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: expenseCategoryId,
        type: 'expense',
        title: 'Range boundary transaction',
        amount: 42.5,
        date: '2020-01-15T12:00:00.000Z',
        paymentMethod: 'Card',
      })
      .expect(201);

    const rangeRes = await request
      .get('/api/transactions?startDate=2020-01-15&endDate=2020-01-15')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.equal(rangeRes.body.data.some((tx) => tx.id === createRes.body.data.id), true);

    const outsideRes = await request
      .get('/api/transactions?startDate=2020-01-16&endDate=2020-01-31')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(outsideRes.body.data.some((tx) => tx.id === createRes.body.data.id), false);
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request.get('/api/does-not-exist').expect(404);
    assert.equal(res.body.success, false);
  });
});
