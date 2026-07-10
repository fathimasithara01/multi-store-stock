const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { createStore, listStores } = require('../controllers/storeController');

const router = express.Router();

router.get('/', requireAuth, listStores);
router.post('/', requireAuth, requireAdmin, createStore);

module.exports = router;
