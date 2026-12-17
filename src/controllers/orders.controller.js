'use strict';

const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const { publicOrder } = require('../utils/serialize');
const { computeTotals } = require('../utils/pricing');
const cartService = require('../services/cart.service');
const orderService = require('../services/order.service');
const v = require('../utils/validate');

const PAYMENT_METHODS = ['fawry', 'wallet', 'card'];

function normalizeAddress(raw) {
  const source = raw || {};
  return {
    name: v.asString(source.name),
    phone: v.normalizePhone(source.phone),
    governorate: v.asString(source.governorate),
    city: v.asString(source.city),
    street: v.asString(source.street),
    building: v.asString(source.building),
    notes: v.asString(source.notes),
  };
}

// POST /api/orders
//   { items:[{type,slug,qty}], couponCode, paymentMethod, shippingAddress:{...} }
// الأسعار بتتحسب من الداتابيز مش من المتصفح.
async function create(req, res) {
  const body = req.body || {};
  const cart = await cartService.loadCart(req.user._id);

  const rawItems = Array.isArray(body.items) && body.items.length ? body.items : cart.items;
  const entries = (rawItems || []).map((item) => ({
    type: item && item.type,
    slug: item && item.slug,
    qty: item && item.qty,
  }));
  const items = await cartService.resolveEntries(entries);
  if (!items.length) throw ApiError.badRequest('Your cart is empty.', 'EMPTY_CART');

  const couponCode = body.couponCode === undefined || body.couponCode === null ? cart.couponCode : body.couponCode;
  const totals = computeTotals(items, couponCode);

  const address = normalizeAddress(body.shippingAddress);
  if (address.name.length < 3) throw ApiError.badRequest('Enter the student full name.', 'INVALID_ADDRESS_NAME');
  if (!v.isEgyptMobile(address.phone)) {
    throw ApiError.badRequest('Enter an Egyptian mobile number: 11 digits starting with 010, 011, 012 or 015.', 'INVALID_ADDRESS_PHONE');
  }
  const hasPhysical = items.some((item) => item.type === 'book');
  if (hasPhysical) {
    if (!address.governorate) throw ApiError.badRequest('Choose the governorate for delivery.', 'MISSING_GOVERNORATE');
    if (address.city.length < 2) throw ApiError.badRequest('Enter your district or neighbourhood.', 'MISSING_CITY');
    if (address.street.length < 6) throw ApiError.badRequest('Enter the street, building and apartment.', 'MISSING_STREET');
  }

  const paymentMethod = PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'fawry';
  const orderNumber = await orderService.nextOrderNumber();
  const paymentRef = paymentMethod === 'card' ? null : orderService.generatePaymentRef();

  const order = await Order.create({
    orderNumber: orderNumber,
    user: req.user._id,
    items: items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    delivery: totals.delivery,
    total: totals.total,
    couponCode: totals.couponCode,
    paymentMethod: paymentMethod,
    paymentRef: paymentRef,
    status: 'pending',
    shippingAddress: address,
  });

  // السلة بتتفضى بعد إنشاء الأوردر (زي أي متجر)
  await cartService.clearCart(cart);

  res.status(201).json({ data: publicOrder(order) });
}

// GET /api/orders — أوردرات المستخدم
async function list(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ data: orders.map(publicOrder) });
}

// GET /api/orders/:orderNumber
async function get(req, res) {
  const order = await Order.findOne({ orderNumber: String(req.params.orderNumber || '') }).lean();
  if (!order) throw ApiError.notFound('This order does not exist.', 'ORDER_NOT_FOUND');
  const isOwner = String(order.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('This order belongs to another account.', 'NOT_ORDER_OWNER');
  }
  res.json({ data: publicOrder(order) });
}

module.exports = { create, list, get };
