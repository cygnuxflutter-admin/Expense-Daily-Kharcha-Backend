const db = require('../../config/db');

// ============================================================
// GET ALL GOALS FOR CURRENT USER
// GET /api/v2/goal
// ============================================================
exports.getGoals = async (req, res) => {
  const userId = req.user.id;
  console.log('[v2 getGoals] START - userId:', userId);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  try {
    const result = await db.query(
      `SELECT id, user_id, title, target_amount, saved_amount, 
              TO_CHAR(target_date, 'YYYY-MM-DD') as target_date,
              status, created_at, updated_at,
              (target_amount - saved_amount) as remaining_amount,
              CASE 
                WHEN target_amount > 0 THEN ROUND((saved_amount / target_amount) * 100, 1)
                ELSE 0 
              END as progress_percentage
       FROM goals_v2 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    console.log('[v2 getGoals] Found:', result.rows.length, 'goals');

    return res.status(200).json({
      success: true,
      status: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('[v2 getGoals] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};

// ============================================================
// CREATE NEW GOAL
// POST /api/v2/goal
// Body: { title, target_amount, target_date }
// ============================================================
exports.createGoal = async (req, res) => {
  const userId = req.user.id;
  const { title, target_amount, target_date } = req.body;

  console.log('[v2 createGoal] START - userId:', userId, 'Body:', req.body);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  if (!title || !title.trim()) {
    return res.status(400).json({ success: false, status: false, message: 'Title is required' });
  }

  const parsedTarget = parseFloat(target_amount);
  if (!parsedTarget || parsedTarget <= 0) {
    return res.status(400).json({ success: false, status: false, message: 'Target amount must be greater than 0' });
  }

  try {
    const result = await db.query(
      `INSERT INTO goals_v2 (user_id, title, target_amount, saved_amount, target_date, status)
       VALUES ($1, $2, $3, 0.00, $4, 'active')
       RETURNING *`,
      [userId, title.trim(), parsedTarget, target_date || null]
    );

    console.log('[v2 createGoal] Goal created with id:', result.rows[0].id);

    return res.status(201).json({
      success: true,
      status: true,
      message: 'Goal created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('[v2 createGoal] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};

// ============================================================
// ADD MONEY TO GOAL (SAVINGS DEPOSIT)
// PUT /api/v2/goal/:id/add-money
// Body: { amount }
// ============================================================
exports.addMoneyToGoal = async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { amount } = req.body;

  console.log('[v2 addMoneyToGoal] START - userId:', userId, 'goalId:', id, 'amount:', amount);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  const depositAmount = parseFloat(amount);
  if (!depositAmount || depositAmount <= 0) {
    return res.status(400).json({ success: false, status: false, message: 'Amount must be greater than 0' });
  }

  try {
    // 1. Fetch current goal
    const goalResult = await db.query(
      'SELECT * FROM goals_v2 WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (goalResult.rows.length === 0) {
      return res.status(404).json({ success: false, status: false, message: 'Goal not found' });
    }

    const goal = goalResult.rows[0];
    const newSavedAmount = parseFloat(goal.saved_amount) + depositAmount;
    const targetAmount = parseFloat(goal.target_amount);
    const newStatus = newSavedAmount >= targetAmount ? 'completed' : 'active';

    // 2. Update goal saved amount and status
    const updatedResult = await db.query(
      `UPDATE goals_v2 
       SET saved_amount = $1, status = $2, updated_at = NOW() 
       WHERE id = $3 AND user_id = $4 
       RETURNING *`,
      [newSavedAmount, newStatus, id, userId]
    );

    console.log('[v2 addMoneyToGoal] Updated saved amount:', newSavedAmount, 'status:', newStatus);

    return res.status(200).json({
      success: true,
      status: true,
      message: newStatus === 'completed' 
        ? '🎉 Congratulations! You have reached your goal!' 
        : 'Money added to goal successfully',
      data: {
        ...updatedResult.rows[0],
        progress_percentage: ROUND_PROGRESS(newSavedAmount, targetAmount),
        remaining_amount: Math.max(0, targetAmount - newSavedAmount)
      }
    });
  } catch (error) {
    console.error('[v2 addMoneyToGoal] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};

function ROUND_PROGRESS(saved, target) {
  if (!target || target <= 0) return 0;
  return parseFloat(((saved / target) * 100).toFixed(1));
}

// ============================================================
// DELETE GOAL
// DELETE /api/v2/goal/:id
// ============================================================
exports.deleteGoal = async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  console.log('[v2 deleteGoal] START - userId:', userId, 'goalId:', id);

  if (!userId) {
    return res.status(401).json({ success: false, status: false, message: 'Unauthorized' });
  }

  try {
    const result = await db.query(
      'DELETE FROM goals_v2 WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, status: false, message: 'Goal not found' });
    }

    return res.status(200).json({
      success: true,
      status: true,
      message: 'Goal deleted successfully'
    });
  } catch (error) {
    console.error('[v2 deleteGoal] ERROR:', error.message);
    return res.status(500).json({ success: false, status: false, message: 'Server error: ' + error.message });
  }
};
