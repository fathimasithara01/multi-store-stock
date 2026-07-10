const Store = require('../models/Store');
const ApiError = require('../utils/ApiError');

async function createStore(req, res, next) {
  try {
    const { name, location } = req.body;
    if (!name) {
      throw new ApiError(400, 'name is required');
    }
    const store = await Store.create({ name, location });
    res.status(201).json(store);
  } catch (err) {
    next(err);
  }
}

async function listStores(req, res, next) {
  try {
    const stores = await Store.find().sort({ name: 1 });
    res.json(stores);
  } catch (err) {
    next(err);
  }
}

module.exports = { createStore, listStores };
