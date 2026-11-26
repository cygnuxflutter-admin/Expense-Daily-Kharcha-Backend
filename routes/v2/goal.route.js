const express = require('express');
const router = express.Router();
const goalController = require('../../controllers/v2/goal.controller');
const verifyToken = require('../../middleware/verifyToken');

// Goal Routes for App 2 (v2)
router.get('/', verifyToken, goalController.getGoals);
router.post('/', verifyToken, goalController.createGoal);
router.put('/:id/add-money', verifyToken, goalController.addMoneyToGoal);
router.delete('/:id', verifyToken, goalController.deleteGoal);

module.exports = router;
