const express = require('express');
const router = express.Router();
const dashboardController = require('../../controllers/v2/dashboard.controller');
const verifyToken = require('../../middleware/verifyToken');

router.get('/summary', verifyToken, dashboardController.getDashboardSummary);

module.exports = router;
