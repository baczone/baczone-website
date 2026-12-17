'use strict';

const media = require('./media');

function publicUser(user) {
  if (!user) return null;
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    role: user.role || 'student',
    grade: user.grade || null,
    phone: user.phone || '',
  };
}

function publicTeacher(teacher) {
  if (!teacher) return null;
  return {
    id: teacher.slug,
    slug: teacher.slug,
    name: teacher.name,
    subject: teacher.subject,
    grades: Array.isArray(teacher.grades) ? teacher.grades : [],
    image: media.toPublicUrl(teacher.image) || '',
    cover: media.toPublicUrl(teacher.cover) || '',
    title: teacher.title || '',
    specialty: teacher.specialty || '',
    badge: teacher.badge || '',
    badgeIcon: teacher.badgeIcon || '',
    rating: Number(teacher.rating) || 0,
    reviews: Number(teacher.reviews) || 0,
    students: Number(teacher.students) || 0,
    experience: Number(teacher.experience) || 0,
    bio: teacher.bio || '',
    about: teacher.about || teacher.bio || '',
    highlights: Array.isArray(teacher.highlights) ? teacher.highlights : [],
    tags: Array.isArray(teacher.tags) ? teacher.tags : [],
    passRate: Number(teacher.passRate) || 0,
    featured: Boolean(teacher.featured),
    timeline: Array.isArray(teacher.timeline) ? teacher.timeline : [],
  };
}

function publicBook(book) {
  if (!book) return null;
  const price = Number(book.price) || 0;
  const oldPrice = book.oldPrice === null || book.oldPrice === undefined ? price : Number(book.oldPrice);
  return {
    id: book.slug,
    slug: book.slug,
    teacherId: book.teacherId || '',
    grade: book.grade || '',
    subject: book.subject || '',
    title: book.title,
    pages: Number(book.pages) || 0,
    note: book.note || '',
    price,
    oldPrice,
    image: media.toPublicUrl(book.image) || '',
    badge: book.badge || '',
    description: book.description || '',
    features: Array.isArray(book.features) ? book.features : [],
    companionCourseId: book.companionCourseId || null,
    featured: Boolean(book.featured),
  };
}

// unlocked = الطالب عنده وصول كامل للكورس (دفع / مدرس الكورس / أدمن) أو الكورس مجاني
function serializeChapter(chapter, index, unlocked) {
  const lessons = (chapter.lessons || []).map((lesson) => {
    const open = unlocked || Boolean(lesson.free);
    return {
      title: lesson.title || '',
      duration: Number(lesson.duration) || 0,
      free: Boolean(lesson.free),
      locked: !open,
      videoUrl: open ? lesson.videoUrl || '' : '',
    };
  });
  return {
    title: chapter.title || 'Month ' + (index + 1),
    description: chapter.description || '',
    poster: media.toPublicUrl(chapter.poster) || '',
    // فيديو الشهر التعريفي برومو عام — بيتعرض للكل
    videoUrl: chapter.videoUrl || '',
    lessons: lessons,
  };
}

function publicCourse(course, options) {
  if (!course) return null;
  const opts = options || {};
  const unlocked = Boolean(opts.unlocked);
  const price = Number(course.price) || 0;
  const oldPrice = course.oldPrice === null || course.oldPrice === undefined ? price : Number(course.oldPrice);
  const chapters = (course.chapters || []).map((chapter, index) => serializeChapter(chapter, index, unlocked));
  const minutes = chapters.reduce(
    (sum, chapter) => sum + chapter.lessons.reduce((inner, lesson) => inner + (Number(lesson.duration) || 0), 0),
    0
  );
  return {
    id: course.slug,
    slug: course.slug,
    teacherId: course.teacherId,
    grade: course.grade,
    subject: course.subject,
    title: course.title,
    arabicTitle: course.arabicTitle || '',
    subtitle: course.subtitle || course.title,
    price: price,
    oldPrice: oldPrice,
    hours: Number(course.hours) || Math.max(1, Math.round(minutes / 60)),
    image: media.toPublicUrl(course.image) || '',
    rating: Number(course.rating) || 0,
    reviewsCount: Number(course.reviewsCount) || 0,
    outcomes: Array.isArray(course.outcomes) ? course.outcomes : [],
    requirements: Array.isArray(course.requirements) ? course.requirements : [],
    chapters: chapters,
    featured: Boolean(course.featured),
    published: course.published !== false,
    reviews: (course.reviews || []).map((review) => ({
      name: review.name || '',
      city: review.city || '',
      rating: Number(review.rating) || 5,
      text: review.text || '',
    })),
    createdAt: course.createdAt || null,
  };
}

function publicOrder(order) {
  if (!order) return null;
  return {
    id: String(order._id || order.id),
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentRef: order.paymentRef || null,
    items: (order.items || []).map((item) => ({
      type: item.type,
      slug: item.slug,
      title: item.title,
      image: media.toPublicUrl(item.image) || '',
      price: Number(item.price) || 0,
      qty: Number(item.qty) || 1,
    })),
    subtotal: Number(order.subtotal) || 0,
    discount: Number(order.discount) || 0,
    delivery: Number(order.delivery) || 0,
    total: Number(order.total) || 0,
    couponCode: order.couponCode || null,
    shippingAddress: order.shippingAddress || {},
    paidAt: order.paidAt || null,
    createdAt: order.createdAt || null,
  };
}

module.exports = { publicUser, publicTeacher, publicBook, publicCourse, publicOrder };
