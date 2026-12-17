'use strict';

const Order = require('../models/Order');

// كل الكورسات اللي المستخدم دفع تمنها فعليًا (أوردر مدفوع)
async function paidCourseSlugs(userId) {
  if (!userId) return new Set();
  const orders = await Order.find({ user: userId, status: 'paid' }).select('items').lean();
  const slugs = new Set();
  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      if (item.type === 'course' && item.slug) slugs.add(item.slug);
    });
  });
  return slugs;
}

// هل المستخدم يقدر يشوف فيديوهات الكورس؟
function canOpenCourse(viewer, teacherProfile, course, paidSlugs) {
  if (!course) return false;
  if (Number(course.price) <= 0) return true; // كورس مجاني مفتوح للكل
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  if (teacherProfile && teacherProfile.slug && teacherProfile.slug === course.teacherId) return true;
  if (paidSlugs && paidSlugs.has(course.slug)) return true;
  return false;
}

module.exports = { paidCourseSlugs, canOpenCourse };
