'use strict';

const User = require('../models/User');
const Teacher = require('../models/Teacher');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/tokens');

function readToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || '';
  if (header.toLowerCase().startsWith('bearer ')) return header.slice(7).trim();
  if (req.headers['x-auth-token']) return String(req.headers['x-auth-token']).trim();
  if (req.cookies && req.cookies['baczone-token']) return String(req.cookies['baczone-token']);
  return '';
}

// بيحمّل المستخدم لو التوكن موجود وصح، وبيسيب req.user = null لو مفيش
async function optionalAuth(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyToken(token);
    if (!payload || !payload.sub) {
      req.user = null;
      return next();
    }
    const user = await User.findById(payload.sub);
    req.user = user || null;
    next();
  } catch (error) {
    next(error);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return next(ApiError.unauthorized('You need to sign in first.', 'AUTH_REQUIRED'));
  }
  next();
}

function requireRole() {
  const roles = Array.prototype.slice.call(arguments);
  return function roleGuard(req, res, next) {
    if (!req.user) return next(ApiError.unauthorized('You need to sign in first.', 'AUTH_REQUIRED'));
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('This action is not allowed for your account.', 'ROLE_FORBIDDEN'));
    }
    next();
  };
}

// بيرجع ملف المدرس المرتبط بالحساب، أو null
async function loadTeacherProfile(user) {
  if (!user || user.role !== 'teacher' || !user.teacher) return null;
  return Teacher.findById(user.teacher);
}

module.exports = { optionalAuth, requireAuth, requireRole, readToken, loadTeacherProfile };
