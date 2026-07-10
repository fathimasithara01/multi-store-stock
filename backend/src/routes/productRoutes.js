const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { createProduct, listProducts } = require('../controllers/productController');

const router = express.Router();

router.get('/', requireAuth, listProducts);
router.post('/', requireAuth, requireAdmin, createProduct);

module.exports = router;
