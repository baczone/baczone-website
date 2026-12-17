'use strict';

const express = require('express');
const mongoose = require('mongoose');

const auth = require('../controllers/auth.controller');
const bootstrap = require('../controllers/bootstrap.controller');
const courses = require('../controllers/courses.controller');
const books = require('../controllers/books.controller');
const teachers = require('../controllers/teachers.controller');
const cart = require('../controllers/cart.controller');
const orders = require('../controllers/orders.controller');
const admin = require('../controllers/admin.controller');

const asyncHandler = require('../utils/asyncHandler');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');
const media = require('../utils/media');
const ApiError = require('../utils/ApiError');

const router = express.Router();

// ---------- صحة السيرفر ----------
router.get('/api/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      service: 'baczone-api',
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      time: new Date().toISOString(),
    },
  });
});

// ---------- الكتالوج كله مرة واحدة ----------
router.get('/api/bootstrap', optionalAuth, asyncHandler(bootstrap.bootstrap));

// ---------- الحسابات ----------
router.post('/api/auth/register', asyncHandler(auth.register));
router.post('/api/auth/register-teacher', asyncHandler(auth.registerTeacher));
router.post('/api/auth/login', asyncHandler(auth.login));
router.post('/api/auth/logout', asyncHandler(auth.logout));
router.get('/api/auth/me', optionalAuth, requireAuth, asyncHandler(auth.me));

// ---------- الكورسات ----------
router.get('/api/courses', optionalAuth, asyncHandler(courses.list));
router.post('/api/courses', optionalAuth, requireRole('teacher', 'admin'), asyncHandler(courses.create));
router.get('/api/courses/:id', optionalAuth, asyncHandler(courses.get));
router.patch('/api/courses/:id', optionalAuth, requireRole('teacher', 'admin'), asyncHandler(courses.update));
router.delete('/api/courses/:id', optionalAuth, requireRole('teacher', 'admin'), asyncHandler(courses.remove));

// ---------- الكتب ----------
router.get('/api/books', asyncHandler(books.list));
router.get('/api/books/:id', asyncHandler(books.get));

// ---------- المدرسين ----------
router.get('/api/teachers', asyncHandler(teachers.list));
router.get('/api/teachers/:slug', asyncHandler(teachers.get));
router.get(
  '/api/teacher/courses',
  optionalAuth,
  requireAuth,
  requireRole('teacher'),
  asyncHandler(async (req, res, next) => {
    const { loadTeacherProfile } = require('../middleware/auth');
    req.teacherProfile = await loadTeacherProfile(req.user);
    if (!req.teacherProfile) throw ApiError.forbidden('Your teacher profile is missing.', 'NO_TEACHER_PROFILE');
    next();
  }),
  asyncHandler(teachers.mine)
);

// ---------- السلة ----------
router.get('/api/cart', optionalAuth, requireAuth, asyncHandler(cart.get));
router.post('/api/cart/items', optionalAuth, requireAuth, asyncHandler(cart.addItem));
router.patch('/api/cart/items/:type/:slug', optionalAuth, requireAuth, asyncHandler(cart.updateItem));
router.delete('/api/cart/items/:type/:slug', optionalAuth, requireAuth, asyncHandler(cart.removeItem));
router.post('/api/cart/coupon', optionalAuth, requireAuth, asyncHandler(cart.applyCoupon));
router.delete('/api/cart/coupon', optionalAuth, requireAuth, asyncHandler(cart.removeCoupon));

// ---------- الأوردرات ----------
router.post('/api/orders', optionalAuth, requireAuth, asyncHandler(orders.create));
router.get('/api/orders', optionalAuth, requireAuth, asyncHandler(orders.list));
router.get('/api/orders/:orderNumber', optionalAuth, requireAuth, asyncHandler(orders.get));

// ---------- المرفوعات العامة (أغلفة الكورسات فقط) ----------
router.get('/api/media/covers/:file', (req, res, next) => {
  const absolute = media.resolveUploadFile('covers/' + String(req.params.file || ''));
  if (!absolute) return next(ApiError.notFound('This image does not exist.', 'MEDIA_NOT_FOUND'));
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(absolute);
});

router.get('/api/media/profiles/:file', (req, res, next) => {
  const absolute = media.resolveUploadFile('profiles/' + String(req.params.file || ''));
  if (!absolute) return next(ApiError.notFound('This image does not exist.', 'MEDIA_NOT_FOUND'));
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(absolute);
});

// ---------- الأدمن ----------
router.post(
  '/api/admin/orders/:orderNumber/mark-paid',
  optionalAuth,
  requireAuth,
  requireRole('admin'),
  asyncHandler(admin.markPaid)
);
router.get(
  '/api/admin/teachers',
  optionalAuth,
  requireAuth,
  requireRole('admin'),
  asyncHandler(admin.listTeachers)
);
router.get(
  '/api/admin/teachers/:slug/id-card',
  optionalAuth,
  requireAuth,
  requireRole('admin'),
  asyncHandler(admin.idCard)
);

module.exports = router;
