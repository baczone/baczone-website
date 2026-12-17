'use strict';

const crypto = require('crypto');

// بيعمل slug من نص إنجليزي، ولو النص عربي/فاضي بيرجع مفتاح عشوائي قصير
function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  return base;
}

function randomKey(length = 6) {
  return crypto.randomBytes(8).toString('hex').slice(0, length);
}

function shortId(length = 8) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
}

// بيدور على slug فاضي: ahmed-samir, ahmed-samir-2, ...
async function uniqueSlug(model, source, fallbackPrefix = 'item') {
  const base = slugify(source) || `${fallbackPrefix}-${randomKey(5)}`;
  let candidate = base;
  let counter = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await model.exists({ slug: candidate })) {
    counter += 1;
    candidate = `${base}-${counter}`;
    if (counter > 200) {
      candidate = `${base}-${randomKey(5)}`;
      break;
    }
  }
  return candidate;
}

module.exports = { slugify, uniqueSlug, randomKey, shortId };
