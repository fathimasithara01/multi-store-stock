const mongoose = require('mongoose');
const Stock = require('../models/Stock');
const Product = require('../models/Product');
const Store = require('../models/Store');
const ApiError = require('../utils/ApiError');

const assertProductAndStoreExist = async (productId, storeId) => {
  const [product, store] = await Promise.all([
    Product.findById(productId),
    Store.findById(storeId),
  ]);
  if (!product) throw new ApiError(404, 'Product not found');
  if (!store) throw new ApiError(404, 'Store not found');
  return { product, store };
}

const applyDelta = async ({ productId, storeId, delta, session }) => {
  if (delta >= 0) {
    const updated = await Stock.findOneAndUpdate(
      { product: productId, store: storeId },
      { $inc: { quantity: delta } },
      { new: true, upsert: true, session, setDefaultsOnInsert: true }
    );
    return updated;
  }

  const need = -delta;
  const updated = await Stock.findOneAndUpdate(
    { product: productId, store: storeId, quantity: { $gte: need } },
    { $inc: { quantity: delta } },
    { new: true, session }
  );

  if (!updated) {
    throw new ApiError(409, 'Insufficient stock for this operation');
  }

  return updated;
}

const adjustStock= async ({ productId, storeId, delta }) =>{
  if (!Number.isInteger(delta) || delta === 0) {
    throw new ApiError(400, 'delta must be a non-zero integer');
  }

  await assertProductAndStoreExist(productId, storeId);

  const stock = await applyDelta({ productId, storeId, delta });
  return stock;
}

const transferStock = async  ({ productId, fromStoreId, toStoreId, quantity })=> {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ApiError(400, 'quantity must be a positive integer');
  }
  if (String(fromStoreId) === String(toStoreId)) {
    throw new ApiError(400, 'fromStore and toStore must be different');
  }

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');
  const [fromStore, toStore] = await Promise.all([
    Store.findById(fromStoreId),
    Store.findById(toStoreId),
  ]);
  if (!fromStore) throw new ApiError(404, 'Source store not found');
  if (!toStore) throw new ApiError(404, 'Destination store not found');

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const source = await applyDelta({
        productId,
        storeId: fromStoreId,
        delta: -quantity,
        session,
      });
      const destination = await applyDelta({
        productId,
        storeId: toStoreId,
        delta: quantity,
        session,
      });
      result = { source, destination };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

const listStock = async ({ threshold, productId, storeId }) => {
  const filter = {};
  if (productId) filter.product = productId;
  if (storeId) filter.store = storeId;
  if (threshold !== undefined) {
    const n = Number(threshold);
    if (Number.isNaN(n)) throw new ApiError(400, 'threshold must be a number');
    filter.quantity = { $lte: n };
  }

  return Stock.find(filter)
    .populate('product', 'name sku')
    .populate('store', 'name location')
    .sort({ updatedAt: -1 });
}

module.exports = {
  adjustStock,
  transferStock,
  listStock,
  assertProductAndStoreExist,
};
