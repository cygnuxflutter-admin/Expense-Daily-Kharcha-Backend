const express = require('express');
const router = express.Router();
const categoryController = require('../../controllers/v2/category.controller');
const verifyToken = require('../../middleware/verifyToken');

// Optional token check: if Authorization header exists, decode it, else proceed as guest
router.get('/', (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return verifyToken(req, res, next);
  }
  next();
}, categoryController.getCategories);

router.post('/', verifyToken, categoryController.addCategory);

module.exports = router;
