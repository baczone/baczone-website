'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('./ApiError');

// كل المرفوعات بتتخزن بره أي مجلد عام: private/uploads/...
// الصور اللي بتتخزن في الداتابيز بتتكتب بالشكل: media:covers/<file>
const UPLOAD_ROOT = path.join(env.ROOT, 'private', 'uploads');
const KINDS = {
  covers: { dir: 'covers', maxBytes: 5 * 1024 * 1024, public: true },
  idcards: { dir: 'id-cards', maxBytes: 8 * 1024 * 1024, public: false },
  profiles: { dir: 'profiles', maxBytes: 5 * 1024 * 1024, public: true },
};
const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const MEDIA_PREFIX = 'media:';

function ensureDirs() {
  Object.values(KINDS).forEach((kind) => {
    fs.mkdirSync(path.join(UPLOAD_ROOT, kind.dir), { recursive: true });
  });
}

function parseDataUrl(value) {
  const text = String(value || '');
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(text);
  if (!match) return null;
  const mime = match[1].toLowerCase().replace('image/jpg', 'image/jpeg');
  const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  return { mime, buffer };
}

// بيرجع 'media:covers/xxxx.jpg' أو null لو مفيش صورة
function saveImage(value, kindName) {
  const kind = KINDS[kindName];
  if (!kind) throw new Error('Unknown upload kind: ' + kindName);
  const parsed = parseDataUrl(value);
  if (!parsed) return null;
  const extension = EXTENSIONS[parsed.mime];
  if (!extension) throw ApiError.badRequest('Only PNG, JPG or WEBP images are allowed.', 'INVALID_IMAGE');
  if (!parsed.buffer.length) throw ApiError.badRequest('That image file is empty.', 'INVALID_IMAGE');
  if (parsed.buffer.length > kind.maxBytes) {
    throw ApiError.badRequest('The image must be ' + Math.round(kind.maxBytes / (1024 * 1024)) + ' MB or smaller.', 'IMAGE_TOO_LARGE');
  }
  ensureDirs();
  const filename = Date.now() + '-' + crypto.randomBytes(6).toString('hex') + '.' + extension;
  fs.writeFileSync(path.join(UPLOAD_ROOT, kind.dir, filename), parsed.buffer);
  return MEDIA_PREFIX + kind.dir + '/' + filename;
}

// مسار مرفوع داخلي (بدون media:) — لملفات مش عامة زي بطاقة الرقم القومي
function savePrivateImage(value, kindName) {
  const stored = saveImage(value, kindName);
  return stored ? stored.slice(MEDIA_PREFIX.length) : null;
}

function isStoredMedia(value) {
  return String(value || '').startsWith(MEDIA_PREFIX);
}

function toPublicUrl(storedValue) {
  const text = String(storedValue || '');
  if (!text) return '';
  if (!isStoredMedia(text)) return text; // مسار في الواجهة الأمامية أو رابط خارجي زي ما هو
  const relative = text.slice(MEDIA_PREFIX.length);
  return env.PUBLIC_BASE_URL + '/api/media/' + relative;
}

// بيمنع أي خروج بره مجلد المرفوعات (path traversal)
function resolveUploadFile(relativePath) {
  const clean = String(relativePath || '').replace(/\\/g, '/');
  if (!clean || clean.includes('..') || clean.startsWith('/')) return null;
  const absolute = path.resolve(UPLOAD_ROOT, clean);
  if (!absolute.startsWith(UPLOAD_ROOT + path.sep)) return null;
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return null;
  return absolute;
}

// بياخد قيمة من الفورم (data URL أو رابط أو مسار) وبيرجع القيمة اللي تتخزن
function storeImageInput(value, kindName) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (parseDataUrl(text)) {
    const stored = saveImage(text, kindName);
    return stored || '';
  }
  if (/^https?:\/\//i.test(text) || text.startsWith('/')) return text;
  return '';
}

module.exports = {
  MEDIA_PREFIX,
  UPLOAD_ROOT,
  KINDS,
  ensureDirs,
  parseDataUrl,
  saveImage,
  savePrivateImage,
  storeImageInput,
  toPublicUrl,
  isStoredMedia,
  resolveUploadFile,
};
