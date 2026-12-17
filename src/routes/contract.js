'use strict';

// كل الطلبات اللي الواجهة الأمامية المنشورة (baczone-react.vercel.app) بتنادي عليها،
// مستخرجة من ملف الـ JS المبني: /assets/index-CaxKxJdJ.js
// الشكل: [method, path, ملاحظة عن شكل الطلب/الرد]
const FRONTEND_CONTRACT = [
  ['GET', '/api/bootstrap', 'كل الكتالوج + المستخدم + السلة'],
  ['POST', '/api/auth/login', '{email,password} -> {token,user}'],
  ['POST', '/api/auth/register', '{name,email,phone,password,grade} -> {token,user}'],
  ['POST', '/api/auth/register-teacher', '{name,email,phone,password,age,gradeTaught,subject,idCardPhoto} -> {token,user}'],
  ['POST', '/api/auth/logout', '-> 200'],
  ['GET', '/api/auth/me', '-> {teacher:{slug,name,subject,...}}'],
  ['GET', '/api/courses', '-> {data:[course]}'],
  ['POST', '/api/courses', '{title,subtitle,grade,subject,price,image,chapters,published} -> {data:course}'],
  ['GET', '/api/courses/:id', '-> {data:course}'],
  ['PATCH', '/api/courses/:id', '{title,subtitle,price,subject,grade,chapters} -> {data:course}'],
  ['DELETE', '/api/courses/:id', '-> 200'],
  ['GET', '/api/cart', '-> {data:cart}'],
  ['POST', '/api/cart/items', '{type,slug,qty} -> {data:cart}'],
  ['PATCH', '/api/cart/items/:type/:slug', '{qty} -> {data:cart}'],
  ['DELETE', '/api/cart/items/:type/:slug', '-> {data:cart}'],
  ['POST', '/api/cart/coupon', '{code} -> {data:cart}'],
  ['DELETE', '/api/cart/coupon', '-> {data:cart}'],
  ['POST', '/api/orders', '{items,couponCode,paymentMethod,shippingAddress} -> {data:order}'],
];

module.exports = { FRONTEND_CONTRACT };
