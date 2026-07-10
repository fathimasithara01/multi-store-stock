const mongoose = require('mongoose');

// One document per (product, store) pair. quantity is only ever mutated
// through atomic, conditional updates (see services/stockService.js) so
// that "never negative" holds even under concurrent writes - we never
// read a quantity in JS and then write it back.
const stockSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

stockSchema.index({ product: 1, store: 1 }, { unique: true });

module.exports = mongoose.model('Stock', stockSchema);
