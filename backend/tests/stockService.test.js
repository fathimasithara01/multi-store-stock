const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');
const Product = require('../src/models/Product');
const Store = require('../src/models/Store');
const Stock = require('../src/models/Stock');
const stockService = require('../src/services/stockService');

jest.setTimeout(30000);

beforeAll(setupTestDB);
afterAll(teardownTestDB);
afterEach(clearCollections);

async function seedProductAndStores() {
  const product = await Product.create({ name: 'Widget', sku: 'WID-1' });
  const storeA = await Store.create({ name: 'Store A' });
  const storeB = await Store.create({ name: 'Store B' });
  return { product, storeA, storeB };
}

describe('adjustStock', () => {
  it('restocks a store from zero', async () => {
    const { product, storeA } = await seedProductAndStores();
    const stock = await stockService.adjustStock({
      productId: product._id,
      storeId: storeA._id,
      delta: 50,
    });
    expect(stock.quantity).toBe(50);
  });

  it('rejects a decrement that would go below zero', async () => {
    const { product, storeA } = await seedProductAndStores();
    await stockService.adjustStock({ productId: product._id, storeId: storeA._id, delta: 10 });

    await expect(
      stockService.adjustStock({ productId: product._id, storeId: storeA._id, delta: -20 })
    ).rejects.toMatchObject({ statusCode: 409 });

    const stock = await Stock.findOne({ product: product._id, store: storeA._id });
    expect(stock.quantity).toBe(10);
  });

  it('never lets stock go negative under concurrent decrements on the last units', async () => {
    const { product, storeA } = await seedProductAndStores();
    await stockService.adjustStock({ productId: product._id, storeId: storeA._id, delta: 10 });

    // Fire 10 concurrent "sell 2" requests against 10 units of stock.
    // Only 5 can succeed; the rest must be rejected, and the final
    // quantity must be exactly 0, never negative.
    const attempts = Array.from({ length: 10 }, () =>
      stockService
        .adjustStock({ productId: product._id, storeId: storeA._id, delta: -2 })
        .then(() => 'ok')
        .catch(() => 'rejected')
    );

    const results = await Promise.all(attempts);
    const succeeded = results.filter((r) => r === 'ok').length;
    expect(succeeded).toBe(5);

    const stock = await Stock.findOne({ product: product._id, store: storeA._id });
    expect(stock.quantity).toBe(0);
  });
});

describe('transferStock', () => {
  it('moves quantity from source to destination atomically', async () => {
    const { product, storeA, storeB } = await seedProductAndStores();
    await stockService.adjustStock({ productId: product._id, storeId: storeA._id, delta: 30 });

    const result = await stockService.transferStock({
      productId: product._id,
      fromStoreId: storeA._id,
      toStoreId: storeB._id,
      quantity: 12,
    });
    expect(result.source.quantity).toBe(18);
    expect(result.destination.quantity).toBe(12);

    const [from, to] = await Promise.all([
      Stock.findOne({ product: product._id, store: storeA._id }),
      Stock.findOne({ product: product._id, store: storeB._id }),
    ]);
    expect(from.quantity).toBe(18);
    expect(to.quantity).toBe(12);
  });

  it('rejects a transfer that exceeds available source stock, leaving both sides untouched', async () => {
    const { product, storeA, storeB } = await seedProductAndStores();
    await stockService.adjustStock({ productId: product._id, storeId: storeA._id, delta: 5 });

    await expect(
      stockService.transferStock({
        productId: product._id,
        fromStoreId: storeA._id,
        toStoreId: storeB._id,
        quantity: 999,
      })
    ).rejects.toMatchObject({ statusCode: 409 });

    const [from, to] = await Promise.all([
      Stock.findOne({ product: product._id, store: storeA._id }),
      Stock.findOne({ product: product._id, store: storeB._id }),
    ]);
    expect(from.quantity).toBe(5);
    expect(to).toBeNull();
  });

  it('rejects a transfer to the same store', async () => {
    const { product, storeA } = await seedProductAndStores();
    await expect(
      stockService.transferStock({
        productId: product._id,
        fromStoreId: storeA._id,
        toStoreId: storeA._id,
        quantity: 1,
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects a non-positive transfer quantity', async () => {
    const { product, storeA, storeB } = await seedProductAndStores();
    await expect(
      stockService.transferStock({
        productId: product._id,
        fromStoreId: storeA._id,
        toStoreId: storeB._id,
        quantity: 0,
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('product SKU uniqueness', () => {
  it('rejects a duplicate SKU at the data layer', async () => {
    await Product.create({ name: 'Widget', sku: 'DUP-1' });
    await expect(Product.create({ name: 'Other', sku: 'DUP-1' })).rejects.toThrow();
  });
});
