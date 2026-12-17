'use strict';

const { site } = require('../config/site');

// نفس حساب الموقع القديم بالحرف (js/cart.js):
//   discount = min(coupon.discount, subtotal) لو الكوبون صح وفيه عناصر
//   delivery = 35 لو السلة فيها كتاب مطبوع
//   total    = subtotal - discount + delivery (مش بيقل عن صفر)
function computeTotals(items, couponCode) {
  const list = Array.isArray(items) ? items : [];
  const subtotal = list.reduce((sum, item) => sum + asNumber(item.price) * asNumber(item.qty, 1), 0);
  const code = String(couponCode || '').trim().toUpperCase();
  const couponAccepted = Boolean(code) && code === String(site.coupon.code).toUpperCase() && list.length > 0;
  const discount = couponAccepted ? Math.min(Number(site.coupon.discount) || 0, subtotal) : 0;
  const delivery = list.some((item) => item.type === 'book') ? Number(site.deliveryFee) || 0 : 0;
  const total = Math.max(0, subtotal - discount + delivery);
  return { subtotal, discount, delivery, total, couponAccepted, couponCode: couponAccepted ? site.coupon.code : null };
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

module.exports = { computeTotals };
