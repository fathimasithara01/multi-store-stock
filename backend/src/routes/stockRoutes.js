const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { adjust, transfer, list } = require('../controllers/stockController');

const router = express.Router();

router.get('/', requireAuth, list);
router.post('/adjust', requireAuth, requireAdmin, adjust);
router.post('/transfer', requireAuth, requireAdmin, transfer);

module.exports = router;
