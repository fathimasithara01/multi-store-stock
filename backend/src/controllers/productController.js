const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

async function createProduct(req, res, next) {
  try {
    const { name, sku } = req.body;
    if (!name || !sku) {
      throw new ApiError(400, 'name and sku are required');
    }
    const product = await Product.create({ name, sku });
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

async function listProducts(req, res, next) {
  try {
    const products = await Product.find().sort({ name: 1 });
    res.json(products);
  } catch (err) {
    next(err);
  }
}

module.exports = { createProduct, listProducts };
