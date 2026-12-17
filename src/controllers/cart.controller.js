'use strict';

const cartService = require('../services/cart.service');

// GET /api/cart
async function get(req, res) {
  const cart = await cartService.loadCart(req.user._id);
  res.json({ data: await cartService.cartPayload(cart) });
}

// POST /api/cart/items  { type, slug, qty }
async function addItem(req, res) {
  const payload = await cartService.addItem(req.user._id, req.body || {});
  res.json({ data: payload });
}

// PATCH /api/cart/items/:type/:slug  { qty }
async function updateItem(req, res) {
  const payload = await cartService.setQty(
    req.user._id,
    req.params.type,
    req.params.slug,
    (req.body || {}).qty
  );
  res.json({ data: payload });
}

// DELETE /api/cart/items/:type/:slug
async function removeItem(req, res) {
  const payload = await cartService.removeItem(req.user._id, req.params.type, req.params.slug);
  res.json({ data: payload });
}

// POST /api/cart/coupon  { code }
async function applyCoupon(req, res) {
  const payload = await cartService.applyCoupon(req.user._id, (req.body || {}).code);
  res.json({ data: payload });
}

// DELETE /api/cart/coupon
async function removeCoupon(req, res) {
  const payload = await cartService.removeCoupon(req.user._id);
  res.json({ data: payload });
}

module.exports = { get, addItem, updateItem, removeItem, applyCoupon, removeCoupon };
