'use strict';

// npm run routes
// بيطبع كل الراوتس اللي السيرفر بيرد عليها، ويتأكد إن كل اللي
// الواجهة الأمامية بتنادي عليه موجود فعلًا.

const { createApp, listRoutes } = require('../src/app');
const { FRONTEND_CONTRACT } = require('../src/routes/contract');

function normalize(path) {
  return String(path || '')
    .replace(/\/+$/, '')
    .replace(/:[A-Za-z0-9_]+/g, ':param');
}

const app = createApp();
const table = listRoutes(app);

console.log('\nراوتس الباك-إند (' + table.length + '):\n');
const sorted = table.slice().sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
sorted.forEach((route) => {
  console.log('  ' + route.method.padEnd(7) + route.path);
});

const available = new Set(table.map((route) => route.method + ' ' + normalize(route.path)));
const missing = FRONTEND_CONTRACT.filter((entry) => !available.has(entry[0] + ' ' + normalize(entry[1])));

console.log('\nعقد الواجهة الأمامية (' + FRONTEND_CONTRACT.length + ' طلب):');
if (!missing.length) {
  console.log('  ✔ كل الطلبات اللي الواجهة بتنادي عليها موجودة.\n');
  process.exit(0);
}
console.log('  ✘ ناقص ' + missing.length + ':');
missing.forEach((entry) => console.log('    - ' + entry[0] + ' ' + entry[1] + '   (' + entry[2] + ')'));
console.log('');
process.exit(1);
