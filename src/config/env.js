'use strict';

const path = require('path');
const fs = require('fs');

// .env lives in the project root, whatever folder the command was run from.
const ROOT = path.resolve(__dirname, '..', '..');
const ENV_FILE = path.join(ROOT, '.env');
if (fs.existsSync(ENV_FILE)) {
  require('dotenv').config({ path: ENV_FILE });
}

function bool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

const env = {
  ROOT,
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 4000),
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/baczone',
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL || 'http://localhost:4000').replace(/\/+$/, ''),
  CORS_ORIGINS: process.env.CORS_ORIGINS || '*',
  JSON_LIMIT: process.env.JSON_LIMIT || '12mb',
  LOG_REQUESTS: bool(process.env.LOG_REQUESTS, true),
};

if (!env.JWT_SECRET) {
  console.error('\n[خطأ] JWT_SECRET مش موجود في ملف .env — افتح ملف .env وحط قيمة طويلة عشوائية.');
  console.error('[error] JWT_SECRET is missing from .env\n');
  process.exit(1);
}
if (env.JWT_SECRET.length < 24) {
  console.error('\n[تحذير] JWT_SECRET قصير جدًا — استخدم 32 حرف عشوائي على الأقل.\n');
}

module.exports = env;
