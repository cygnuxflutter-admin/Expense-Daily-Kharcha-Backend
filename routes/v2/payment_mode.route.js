const express = require('express');
const router = express.Router();
const paymentModeController = require('../../controllers/v2/payment_mode.controller');

// Public route for payment modes
router.get('/', paymentModeController.getPaymentModes);

module.exports = router;
