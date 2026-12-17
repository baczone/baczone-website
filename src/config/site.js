'use strict';

// بيانات الموقع الثابتة اللي الواجهة الأمامية بتقراها من /api/bootstrap
// (نفس القيم الموجودة في الواجهة، ومصدرها الأصلي هو ملف data.js بتاع الموقع القديم).
const data = require('./site.json');

module.exports = {
  site: data.site,
  grades: data.grades,
  subjects: data.subjects,
  governorates: data.governorates,
  testimonials: data.testimonials,
  gradeKeys: Object.keys(data.grades),
  subjectKeys: Object.keys(data.subjects),
  coupon: data.site.coupon,
  deliveryFee: data.site.deliveryFee,
};
