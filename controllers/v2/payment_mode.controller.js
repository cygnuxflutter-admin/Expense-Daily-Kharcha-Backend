const db = require('../../config/db');

// Get Payment Modes for App 2 (v2)
exports.getPaymentModes = async (req, res) => {
  console.log('[v2 getPaymentModes] START');
  try {
    const modes = await db.query('SELECT * FROM payment_modes_v2 ORDER BY id ASC');
    console.log('[v2 getPaymentModes] Found:', modes.rows.length, 'modes');
    return res.status(200).json({ success: true, count: modes.rows.length, data: modes.rows });
  } catch (error) {
    console.error('[v2 getPaymentModes] ERROR:', error.message);
    return res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};
