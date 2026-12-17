'use strict';

const crypto = require('crypto');
const Order = require('../models/Order');
const Counter = require('../models/Counter');
const ApiError = require('../utils/ApiError');

// رقم أوردر مقروء: BZ-2026-0001
async function nextOrderNumber() {
  const year = new Date().getFullYear();
  const seq = await Counter.next('order-' + year);
  return 'BZ-' + year + '-' + String(seq).padStart(4, '0');
}

// كود دفع وهمي (فوري/محفظة) — 10 أرقام
function generatePaymentRef() {
  const digits = crypto.randomBytes(6).toString('hex').replace(/\D/g, '');
  const fallback = String(Math.floor(Math.random() * 1e10)).padStart(10, '0');
  return (digits + fallback).slice(0, 10);
}

async function markOrderPaid(orderNumber, actor) {
  const key = String(orderNumber || '').trim();
  if (!key) throw ApiError.badRequest('Pass the order number, e.g. BZ-2026-0001.', 'MISSING_ORDER_NUMBER');
  const order = await Order.findOne({ orderNumber: key });
  if (!order) throw ApiError.notFound('No order with number ' + key + '.', 'ORDER_NOT_FOUND');
  if (order.status === 'paid') {
    return { order: order, changed: false };
  }
  order.status = 'paid';
  order.paidAt = new Date();
  order.paidBy = actor || 'mark-paid-script';
  await order.save();
  return { order: order, changed: true };
}

module.exports = { nextOrderNumber, generatePaymentRef, markOrderPaid };
