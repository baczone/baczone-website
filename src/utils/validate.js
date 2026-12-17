'use strict';

const ApiError = require('./ApiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function asString(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function isEmail(value) {
  return EMAIL_RE.test(asString(value));
}

// 010 / 011 / 012 / 015 + 8 أرقام — وبيتقبل +20 أو 0020 في الأول
function normalizePhone(value) {
  return asString(value)
    .replace(/[\s-]/g, '')
    .replace(/^\+?20/, '0')
    .replace(/^0020/, '0');
}

function isEgyptMobile(value) {
  return /^01[0125]\d{8}$/.test(normalizePhone(value));
}

function passwordProblems(password) {
  const value = String(password || '');
  const problems = [];
  if (value.length < 8) problems.push('at least 8 characters');
  if (!/[a-z]/i.test(value)) problems.push('a letter');
  if (!/\d/.test(value)) problems.push('a number');
  return problems;
}

function requireName(value) {
  const name = asString(value);
  if (name.length < 3) throw ApiError.badRequest('Enter your full name (at least 3 characters).', 'INVALID_NAME');
  if (name.length > 120) throw ApiError.badRequest('This name is too long.', 'INVALID_NAME');
  return name;
}

function requireEmail(value) {
  const email = asString(value).toLowerCase();
  if (!isEmail(email)) throw ApiError.badRequest('Enter a valid email address, e.g. name@example.com.', 'INVALID_EMAIL');
  return email;
}

function requirePhone(value) {
  const phone = normalizePhone(value);
  if (!isEgyptMobile(phone)) {
    throw ApiError.badRequest('Enter an Egyptian mobile number: 11 digits starting with 010, 011, 012 or 015.', 'INVALID_PHONE');
  }
  return phone;
}

function requirePassword(value) {
  const problems = passwordProblems(value);
  if (problems.length) {
    throw ApiError.badRequest('Use at least 8 characters with a letter and a number.', 'WEAK_PASSWORD', problems);
  }
  return String(value);
}

function oneOf(value, allowed, message, code) {
  const clean = asString(value);
  if (!allowed.includes(clean)) throw ApiError.badRequest(message, code);
  return clean;
}

function asStringArray(value, limit = 40) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => asString(entry))
    .filter(Boolean)
    .slice(0, limit);
}

module.exports = {
  asString,
  asNumber,
  asStringArray,
  isEmail,
  isEgyptMobile,
  normalizePhone,
  passwordProblems,
  requireEmail,
  requireName,
  requirePassword,
  requirePhone,
  oneOf,
};
