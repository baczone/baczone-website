'use strict';

const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['course', 'book'], required: true },
    slug: { type: String, required: true },
    qty: { type: Number, default: 1, min: 1, max: 10 },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    items: { type: [cartItemSchema], default: [] },
    couponCode: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
