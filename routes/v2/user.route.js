const express = require('express');
const router = express.Router();
const userController = require('../../controllers/v2/user.controller');
const verifyToken = require('../../middleware/verifyToken');

router.get('/profile', verifyToken, userController.getProfile);
router.put('/profile', verifyToken, userController.updateProfile);
router.delete('/profile', verifyToken, userController.deleteAccount);

// Ad Settings (Per-User)
router.put('/:id/ad-settings', verifyToken, userController.updateAdSettings);

module.exports = router;
