const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");

const createProduct = async (req, res, next) => {
  try {
    const { name, sku } = req.body;

    if (!name || !sku) {
      throw new ApiError(400, "Name and SKU are required");
    }

    const normalizedName = name.trim();
    const normalizedSku = sku.trim().toUpperCase();

    const existingProduct = await Product.findOne({
      sku: normalizedSku,
      
    }).lean();

    if (existingProduct) {
      throw new ApiError(409, "SKU already exists");
    }

    const product = await Product.create({
      name: normalizedName,
      sku: normalizedSku,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (err) {
    next(err);
  }
};

const listProducts = async (req, res, next) => {
  try {
    const products = await Product.find().sort({ name: 1 }).lean();
    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createProduct, listProducts };
