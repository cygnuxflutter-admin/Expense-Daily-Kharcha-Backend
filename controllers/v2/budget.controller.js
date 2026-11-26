const db = require('../../config/db');

// ============================================================
// GET CURRENT MONTH'S BUDGET & SPENDING
// GET /api/v2/budget/current?month=11&year=2026
// ============================================================
exports.getCurrentBudget = async (req, res) => {
  const userId = req.user.id;
  console.log('[v2 getCurrentBudget] START - userId:', userId);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  const now = new Date();
  const month = req.query.month ? parseInt(req.query.month) : now.getMonth() + 1;
  const year = req.query.year ? parseInt(req.query.year) : now.getFullYear();

  try {
    // 1. Get budget for the target month & year
    const budgetResult = await db.query(
      'SELECT * FROM budgets_v2 WHERE user_id = $1 AND month = $2 AND year = $3',
      [userId, month, year]
    );

    const hasBudget = budgetResult.rows.length > 0;
    const budgetAmount = hasBudget ? parseFloat(budgetResult.rows[0].amount) : 0;

    // 2. Calculate total expenses (debit transactions) for this user, month & year
    const expenseResult = await db.query(
      `SELECT COALESCE(SUM(amount), 0) as total 
       FROM wallet_transactions_v2 
       WHERE user_id = $1 
         AND transaction_type = 'debit' 
         AND EXTRACT(MONTH FROM expense_date) = $2 
         AND EXTRACT(YEAR FROM expense_date) = $3`,
      [userId, month, year]
    );

    const spentAmount = parseFloat(expenseResult.rows[0].total) || 0;
    const remainingAmount = budgetAmount - spentAmount;
    const spentPercentage = budgetAmount > 0 
      ? parseFloat(((spentAmount / budgetAmount) * 100).toFixed(1)) 
      : 0;
    const isExceeded = hasBudget ? spentAmount > budgetAmount : false;

    console.log('[v2 getCurrentBudget] Result:', {
      month,
      year,
      budgetAmount,
      spentAmount,
      remainingAmount,
      spentPercentage,
      isExceeded,
      hasBudget
    });

    return res.status(200).json({
      success: true,
      status: true,
      data: {
        budgetAmount,
        spentAmount,
        remainingAmount,
        spentPercentage,
        isExceeded,
        month,
        year,
        hasBudget
      }
    });
  } catch (error) {
    console.error('[v2 getCurrentBudget] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};

// ============================================================
// SET OR UPDATE BUDGET (UPSERT)
// POST /api/v2/budget
// Body: { amount, month, year }
// ============================================================
exports.setBudget = async (req, res) => {
  const userId = req.user.id;
  const { amount, month, year } = req.body;

  console.log('[v2 setBudget] START - userId:', userId, 'Body:', req.body);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  const parsedAmount = parseFloat(amount);
  if (!parsedAmount || parsedAmount <= 0) {
    return res.status(400).json({ success: false, status: false, message: 'Amount must be greater than 0' });
  }

  const now = new Date();
  const targetMonth = month ? parseInt(month) : now.getMonth() + 1;
  const targetYear = year ? parseInt(year) : now.getFullYear();

  if (targetMonth < 1 || targetMonth > 12) {
    return res.status(400).json({ success: false, status: false, message: 'Invalid month (must be between 1 and 12)' });
  }

  try {
    const result = await db.query(
      `INSERT INTO budgets_v2 (user_id, amount, month, year, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id, month, year)
       DO UPDATE SET amount = $2, updated_at = NOW()
       RETURNING *`,
      [userId, parsedAmount, targetMonth, targetYear]
    );

    console.log('[v2 setBudget] Budget saved successfully:', result.rows[0].id);

    return res.status(200).json({
      success: true,
      status: true,
      message: 'Budget set successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('[v2 setBudget] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};

// ============================================================
// DELETE BUDGET
// DELETE /api/v2/budget?month=11&year=2026
// ============================================================
exports.deleteBudget = async (req, res) => {
  const userId = req.user.id;
  const now = new Date();
  const month = req.query.month || req.body.month ? parseInt(req.query.month || req.body.month) : now.getMonth() + 1;
  const year = req.query.year || req.body.year ? parseInt(req.query.year || req.body.year) : now.getFullYear();

  console.log('[v2 deleteBudget] START - userId:', userId, 'month:', month, 'year:', year);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  try {
    const result = await db.query(
      'DELETE FROM budgets_v2 WHERE user_id = $1 AND month = $2 AND year = $3 RETURNING id',
      [userId, month, year]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, status: false, message: 'Budget not found for this month' });
    }

    return res.status(200).json({
      success: true,
      status: true,
      message: 'Budget removed successfully'
    });
  } catch (error) {
    console.error('[v2 deleteBudget] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};
