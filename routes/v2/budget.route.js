const express = require('express');
const router = express.Router();
const budgetController = require('../../controllers/v2/budget.controller');
const verifyToken = require('../../middleware/verifyToken');

// Budget Routes for App 2 (v2)
router.get('/current', verifyToken, budgetController.getCurrentBudget);
router.post('/', verifyToken, budgetController.setBudget);
router.delete('/', verifyToken, budgetController.deleteBudget);

module.exports = router;
