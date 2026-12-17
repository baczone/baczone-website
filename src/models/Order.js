'use strict';

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['course', 'book'], required: true },
    slug: { type: String, required: true },
    title: { type: String, default: '' },
    image: { type: String, default: '' },
    price: { type: Number, default: 0 },
    qty: { type: Number, default: 1 },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    governorate: { type: String, default: '' },
    city: { type: String, default: '' },
    street: { type: String, default: '' },
    building: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    delivery: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    couponCode: { type: String, default: null },
    paymentMethod: { type: String, enum: ['fawry', 'wallet', 'card'], default: 'fawry' },
    paymentRef: { type: String, default: null },
    status: { type: String, enum: ['pending', 'paid', 'cancelled', 'failed'], default: 'pending', index: true },
    shippingAddress: { type: addressSchema, default: () => ({}) },
    paidAt: { type: Date, default: null },
    paidBy: { type: String, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Order', orderSchema);
