const db = require('../../config/db');

// Get Categories for App 2 (v2) - Returns Default categories + User's Custom categories
exports.getCategories = async (req, res) => {
  const { type } = req.query;
  const userId = req.user ? req.user.id : null;
  console.log(`[v2 getCategories] START - type: ${type || 'all'}, userId: ${userId || 'guest'}`);
  
  try {
    let query = 'SELECT * FROM categories_v2 WHERE 1=1';
    let params = [];

    if (type === 'income' || type === 'expense') {
      params.push(type);
      query += ` AND category_type = $${params.length}`;
    }

    if (userId) {
      params.push(userId);
      query += ` AND (user_id IS NULL OR user_id = $${params.length})`;
    } else {
      query += ` AND user_id IS NULL`;
    }

    query += " ORDER BY CASE WHEN LOWER(name) LIKE '%other%' THEN 1 ELSE 0 END ASC, id ASC";

    const categories = await db.query(query, params);
    console.log('[v2 getCategories] Found:', categories.rows.length, 'categories');
    return res.status(200).json({
      success: true,
      count: categories.rows.length,
      data: categories.rows
    });
  } catch (error) {
    console.error('[v2 getCategories] ERROR:', error.message);
    return res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};

// Add Category for App 2 (v2) - Supports custom category_type and user ownership
exports.addCategory = async (req, res) => {
  const { name, icon, color, category_type } = req.body;
  const userId = req.user ? req.user.id : null;
  console.log('[v2 addCategory] START - name:', name, 'type:', category_type, 'userId:', userId);

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }

  const type = (category_type && category_type.toLowerCase() === 'income') ? 'income' : 'expense';

  try {
    const newCategory = await db.query(
      `INSERT INTO categories_v2 (name, icon, color, category_type, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name.trim(), icon || 'more_horiz', color || '#22C55E', type, userId]
    );

    console.log('[v2 addCategory] Created:', newCategory.rows[0].id);
    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: newCategory.rows[0]
    });
  } catch (error) {
    console.error('[v2 addCategory] ERROR:', error.message);
    return res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};
