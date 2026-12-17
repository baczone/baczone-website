'use strict';

const Cart = require('../models/Cart');
const Course = require('../models/Course');
const Book = require('../models/Book');
const { computeTotals } = require('../utils/pricing');
const ApiError = require('../utils/ApiError');
const media = require('../utils/media');

const MAX_BOOK_QTY = 10;
const TYPES = ['course', 'book'];

async function loadCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

function clampQty(type, qty) {
  if (type === 'course') return 1;
  const number = parseInt(qty, 10);
  if (!Number.isFinite(number) || number < 1) return 1;
  return Math.min(number, MAX_BOOK_QTY);
}

function checkType(type) {
  const clean = String(type || '').trim();
  if (!TYPES.includes(clean)) throw ApiError.badRequest('Item type must be course or book.', 'INVALID_ITEM_TYPE');
  return clean;
}

// بيجيب العنوان والسعر من الداتابيز (مش من المتصفح) — زي الموقع القديم
async function resolveEntries(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const courseSlugs = list.filter((entry) => entry.type === 'course').map((entry) => entry.slug);
  const bookSlugs = list.filter((entry) => entry.type === 'book').map((entry) => entry.slug);
  const [courses, books] = await Promise.all([
    courseSlugs.length ? Course.find({ slug: { $in: courseSlugs }, published: true }).lean() : [],
    bookSlugs.length ? Book.find({ slug: { $in: bookSlugs } }).lean() : [],
  ]);
  const courseMap = new Map(courses.map((course) => [course.slug, course]));
  const bookMap = new Map(books.map((book) => [book.slug, book]));

  const items = [];
  list.forEach((entry) => {
    if (entry.type === 'course') {
      const course = courseMap.get(entry.slug);
      if (!course) return;
      items.push({
        type: 'course',
        slug: course.slug,
        title: course.title,
        image: media.toPublicUrl(course.image),
        price: Number(course.price) || 0,
        qty: 1,
      });
      return;
    }
    const book = bookMap.get(entry.slug);
    if (!book) return;
    items.push({
      type: 'book',
      slug: book.slug,
      title: book.title,
      image: media.toPublicUrl(book.image),
      price: Number(book.price) || 0,
      qty: clampQty('book', entry.qty),
    });
  });
  return items;
}

function payloadFrom(cart, items) {
  const totals = computeTotals(items, cart.couponCode);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  return {
    items: items,
    count: count,
    subtotal: totals.subtotal,
    discount: totals.discount,
    delivery: totals.delivery,
    total: totals.total,
    couponCode: totals.couponCode,
    couponAccepted: totals.couponAccepted,
  };
}

async function cartPayload(cart) {
  const items = await resolveEntries(cart.items || []);
  return payloadFrom(cart, items);
}

async function addItem(userId, body) {
  const type = checkType(body && body.type);
  const slug = String((body && body.slug) || '').trim();
  if (!slug) throw ApiError.badRequest('Which item do you want to add?', 'MISSING_SLUG');
  const qty = clampQty(type, body && body.qty);

  const [course, book] = await Promise.all([
    type === 'course' ? Course.findOne({ slug: slug, published: true }).lean() : null,
    type === 'book' ? Book.findOne({ slug: slug }).lean() : null,
  ]);
  if (type === 'course' && !course) throw ApiError.notFound('This course is not available.', 'COURSE_NOT_FOUND');
  if (type === 'book' && !book) throw ApiError.notFound('This book is not available.', 'BOOK_NOT_FOUND');

  const cart = await loadCart(userId);
  const existing = cart.items.find((item) => item.type === type && item.slug === slug);
  if (existing) {
    existing.qty = type === 'course' ? 1 : clampQty('book', existing.qty + qty);
  } else {
    cart.items.push({ type: type, slug: slug, qty: type === 'course' ? 1 : qty });
  }
  await cart.save();
  return cartPayload(cart);
}

async function setQty(userId, type, slug, qty) {
  const cleanType = checkType(type);
  const cart = await loadCart(userId);
  const existing = cart.items.find((item) => item.type === cleanType && item.slug === slug);
  if (!existing) throw ApiError.notFound('This item is not in your cart.', 'ITEM_NOT_FOUND');
  existing.qty = clampQty(cleanType, qty);
  await cart.save();
  return cartPayload(cart);
}

async function removeItem(userId, type, slug) {
  const cleanType = checkType(type);
  const cart = await loadCart(userId);
  const before = cart.items.length;
  cart.items = cart.items.filter((item) => !(item.type === cleanType && item.slug === slug));
  if (cart.items.length === before) throw ApiError.notFound('This item is not in your cart.', 'ITEM_NOT_FOUND');
  if (!cart.items.length) cart.couponCode = null;
  await cart.save();
  return cartPayload(cart);
}

async function applyCoupon(userId, code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) throw ApiError.badRequest('Enter a coupon code.', 'MISSING_COUPON');
  const cart = await loadCart(userId);
  const items = await resolveEntries(cart.items || []);
  if (!items.length) throw ApiError.badRequest('Your cart is empty.', 'EMPTY_CART');
  // بنفحص الكود قبل ما نغيّر السلة، عشان كود غلط ما يمسحش كوبون شغال
  const probe = computeTotals(items, clean);
  if (!probe.couponAccepted) {
    throw ApiError.badRequest('"' + clean + '" is not a valid coupon code.', 'INVALID_COUPON');
  }
  cart.couponCode = probe.couponCode;
  await cart.save();
  return payloadFrom(cart, items);
}

async function removeCoupon(userId) {
  const cart = await loadCart(userId);
  cart.couponCode = null;
  await cart.save();
  return cartPayload(cart);
}

async function clearCart(cart) {
  cart.items = [];
  cart.couponCode = null;
  await cart.save();
}

module.exports = {
  MAX_BOOK_QTY,
  loadCart,
  resolveEntries,
  cartPayload,
  addItem,
  setQty,
  removeItem,
  applyCoupon,
  removeCoupon,
  clearCart,
  clampQty,
};
