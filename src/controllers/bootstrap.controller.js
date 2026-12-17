'use strict';

const Course = require('../models/Course');
const Book = require('../models/Book');
const Teacher = require('../models/Teacher');
const siteConfig = require('../config/site');
const { publicUser, publicCourse, publicBook, publicTeacher } = require('../utils/serialize');
const { paidCourseSlugs, canOpenCourse } = require('../services/access.service');
const cartService = require('../services/cart.service');
const { loadTeacherProfile } = require('../middleware/auth');

// GET /api/bootstrap
// الواجهة الأمامية بتقرا كل الكتالوج من هنا: المدرسين، الكورسات، الكتب،
// الإعدادات الثابتة، والسلة بتاعة المستخدم لو مسجل دخول.
async function bootstrap(req, res) {
  const viewer = req.user || null;
  const teacherProfile = viewer ? await loadTeacherProfile(viewer) : null;

  const [teachers, courses, books, paidSlugs] = await Promise.all([
    Teacher.find({ status: { $ne: 'suspended' } }).sort({ createdAt: 1, _id: 1 }).lean(),
    Course.find({}).sort({ createdAt: 1, _id: 1 }).lean(),
    Book.find({}).sort({ createdAt: 1, _id: 1 }).lean(),
    viewer ? paidCourseSlugs(viewer._id) : Promise.resolve(new Set()),
  ]);

  let cart = null;
  if (viewer) {
    const cartDoc = await cartService.loadCart(viewer._id);
    cart = await cartService.cartPayload(cartDoc);
  }

  // الكورسات غير المنشورة بتظهر لصاحبها وللأدمن بس
  const visibleCourses = courses.filter((course) => {
    if (course.published !== false) return true;
    if (!viewer) return false;
    if (viewer.role === 'admin') return true;
    return Boolean(teacherProfile && teacherProfile.slug === course.teacherId);
  });

  res.json({
    data: {
      user: publicUser(viewer),
      cart: cart,
      site: siteConfig.site,
      grades: siteConfig.grades,
      subjects: siteConfig.subjects,
      governorates: siteConfig.governorates,
      testimonials: siteConfig.testimonials,
      teachers: teachers.map(publicTeacher),
      books: books.map(publicBook),
      courses: visibleCourses.map((course) =>
        publicCourse(course, { unlocked: canOpenCourse(viewer, teacherProfile, course, paidSlugs) })
      ),
      coupon: siteConfig.coupon,
      deliveryFee: siteConfig.deliveryFee,
    },
  });
}

module.exports = { bootstrap };
