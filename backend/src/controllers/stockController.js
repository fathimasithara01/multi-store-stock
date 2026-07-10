const stockService = require('../services/stockService');
const ApiError = require('../utils/ApiError');

async function adjust(req, res, next) {
  try {
    const { productId, storeId, delta } = req.body;
    if (!productId || !storeId) {
      throw new ApiError(400, 'productId and storeId are required');
    }
    const stock = await stockService.adjustStock({
      productId,
      storeId,
      delta: Number(delta),
    });
    res.json(stock);
  } catch (err) {
    next(err);
  }
}

async function transfer(req, res, next) {
  try {
    const { productId, fromStoreId, toStoreId, quantity } = req.body;
    if (!productId || !fromStoreId || !toStoreId) {
      throw new ApiError(400, 'productId, fromStoreId and toStoreId are required');
    }
    const stock = await stockService.transferStock({
      productId,
      fromStoreId,
      toStoreId,
      quantity: Number(quantity),
    });
    res.json(stock);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { threshold, productId, storeId } = req.query;
    const stock = await stockService.listStock({ threshold, productId, storeId });
    res.json(stock);
  } catch (err) {
    next(err);
  }
}

module.exports = { adjust, transfer, list };
