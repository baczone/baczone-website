'use strict';

const Course = require('../models/Course');
const Teacher = require('../models/Teacher');
const siteConfig = require('../config/site');
const ApiError = require('../utils/ApiError');
const media = require('../utils/media');
const { uniqueSlug } = require('../utils/slug');
const { publicCourse } = require('../utils/serialize');
const { paidCourseSlugs, canOpenCourse } = require('../services/access.service');
const { loadTeacherProfile } = require('../middleware/auth');
const v = require('../utils/validate');

function normalizeChapters(rawChapters) {
  if (!Array.isArray(rawChapters)) return [];
  return rawChapters.slice(0, 24).map((chapter, index) => {
    const source = chapter || {};
    const lessons = Array.isArray(source.lessons) ? source.lessons.slice(0, 60) : [];
    return {
      title: v.asString(source.title) || 'Month ' + (index + 1),
      description: v.asString(source.description),
      poster: media.storeImageInput(source.poster, 'covers'),
      videoUrl: v.asString(source.videoUrl),
      lessons: lessons.map((lesson) => ({
        title: v.asString(lesson && lesson.title),
        videoUrl: v.asString(lesson && lesson.videoUrl),
        duration: Math.max(0, v.asNumber(lesson && lesson.duration, 0)),
        free: Boolean(lesson && lesson.free),
      })),
    };
  });
}

async function findCourse(idOrSlug) {
  const key = String(idOrSlug || '').trim();
  if (!key) throw ApiError.badRequest('Which course?', 'MISSING_COURSE_ID');
  let course = await Course.findOne({ slug: key });
  if (!course && /^[a-f0-9]{24}$/i.test(key)) course = await Course.findById(key);
  return course;
}

function assertCanManage(viewer, teacherProfile, course) {
  if (viewer.role === 'admin') return;
  if (teacherProfile && teacherProfile.slug === course.teacherId) return;
  throw ApiError.forbidden('You can only manage your own courses.', 'NOT_COURSE_OWNER');
}

// GET /api/courses
async function list(req, res) {
  const viewer = req.user || null;
  const teacherProfile = viewer ? await loadTeacherProfile(viewer) : null;
  const query = req.query || {};
  const filter = {};
  if (query.grade) filter.grade = String(query.grade);
  if (query.subject) filter.subject = String(query.subject);
  if (query.teacher || query.teacherId) filter.teacherId = String(query.teacher || query.teacherId);

  const courses = await Course.find(filter).sort({ createdAt: 1, _id: 1 }).limit(500).lean();
  const paidSlugs = viewer ? await paidCourseSlugs(viewer._id) : new Set();
  const search = v.asString(query.query || query.q).toLowerCase();

  const visible = courses.filter((course) => {
    if (course.published === false) {
      if (!viewer) return false;
      if (viewer.role === 'admin') return true;
      if (teacherProfile && teacherProfile.slug === course.teacherId) return true;
      return false;
    }
    return true;
  });

  const filtered = search
    ? visible.filter((course) =>
        [course.title, course.subtitle, course.subject, course.grade].join(' ').toLowerCase().includes(search)
      )
    : visible;

  res.json({
    data: filtered.map((course) =>
      publicCourse(course, { unlocked: canOpenCourse(viewer, teacherProfile, course, paidSlugs) })
    ),
  });
}

// GET /api/courses/:id
async function get(req, res) {
  const viewer = req.user || null;
  const teacherProfile = viewer ? await loadTeacherProfile(viewer) : null;
  const course = await findCourse(req.params.id);
  if (!course) throw ApiError.notFound('This course does not exist.', 'COURSE_NOT_FOUND');
  if (course.published === false) {
    const allowed =
      viewer && (viewer.role === 'admin' || (teacherProfile && teacherProfile.slug === course.teacherId));
    if (!allowed) throw ApiError.notFound('This course does not exist.', 'COURSE_NOT_FOUND');
  }
  const paidSlugs = viewer ? await paidCourseSlugs(viewer._id) : new Set();
  res.json({ data: publicCourse(course, { unlocked: canOpenCourse(viewer, teacherProfile, course, paidSlugs) }) });
}

// POST /api/courses  (مدرس أو أدمن)
async function create(req, res) {
  const viewer = req.user;
  const teacherProfile = await loadTeacherProfile(viewer);
  if (viewer.role !== 'admin' && !teacherProfile) {
    throw ApiError.forbidden('Your teacher profile is missing. Sign up as a teacher first.', 'NO_TEACHER_PROFILE');
  }
  const body = req.body || {};
  const title = v.asString(body.title);
  if (title.length < 3) throw ApiError.badRequest('Enter the course name.', 'INVALID_TITLE');
  const grade = v.oneOf(body.grade, siteConfig.gradeKeys, 'Choose the grade level.', 'INVALID_GRADE');
  const subject = v.oneOf(body.subject, siteConfig.subjectKeys, 'Choose the subject.', 'INVALID_SUBJECT');
  const price = v.asNumber(body.price, NaN);
  if (!Number.isFinite(price) || price < 0) {
    throw ApiError.badRequest('Enter the course price in EGP.', 'INVALID_PRICE');
  }

  let teacherId = teacherProfile ? teacherProfile.slug : '';
  if (viewer.role === 'admin' && body.teacherId) {
    const teacher = await Teacher.findOne({ slug: String(body.teacherId) });
    if (!teacher) throw ApiError.badRequest('This teacher does not exist.', 'TEACHER_NOT_FOUND');
    teacherId = teacher.slug;
  }
  if (!teacherId) throw ApiError.badRequest('Choose the teacher for this course.', 'MISSING_TEACHER');

  const slug = await uniqueSlug(Course, title, 'course');
  const chapters = normalizeChapters(body.chapters);
  const minutes = chapters.reduce(
    (sum, chapter) => sum + chapter.lessons.reduce((inner, lesson) => inner + lesson.duration, 0),
    0
  );

  const course = await Course.create({
    slug: slug,
    teacherId: teacherId,
    teacher: teacherProfile ? teacherProfile._id : null,
    grade: grade,
    subject: subject,
    title: title,
    arabicTitle: v.asString(body.arabicTitle),
    subtitle: v.asString(body.subtitle) || title,
    price: price,
    oldPrice: body.oldPrice === undefined || body.oldPrice === null ? null : v.asNumber(body.oldPrice, price),
    hours: Math.max(1, Math.round(minutes / 60)),
    image: media.storeImageInput(body.image, 'covers') || '/image/image-grade-3.jpg',
    outcomes: v.asStringArray(body.outcomes),
    requirements: v.asStringArray(body.requirements),
    chapters: chapters,
    published: body.published === undefined ? true : Boolean(body.published),
    createdBy: viewer._id,
  });

  res.status(201).json({ data: publicCourse(course, { unlocked: true }) });
}

// PATCH /api/courses/:id
async function update(req, res) {
  const viewer = req.user;
  const teacherProfile = await loadTeacherProfile(viewer);
  const course = await findCourse(req.params.id);
  if (!course) throw ApiError.notFound('This course does not exist.', 'COURSE_NOT_FOUND');
  assertCanManage(viewer, teacherProfile, course);

  const body = req.body || {};
  if (body.title !== undefined) {
    const title = v.asString(body.title);
    if (title.length < 3) throw ApiError.badRequest('Enter the course name.', 'INVALID_TITLE');
    course.title = title;
  }
  if (body.subtitle !== undefined) course.subtitle = v.asString(body.subtitle) || course.title;
  if (body.arabicTitle !== undefined) course.arabicTitle = v.asString(body.arabicTitle);
  if (body.price !== undefined) {
    const price = v.asNumber(body.price, NaN);
    if (!Number.isFinite(price) || price < 0) throw ApiError.badRequest('Enter the course price in EGP.', 'INVALID_PRICE');
    course.price = price;
  }
  if (body.oldPrice !== undefined) {
    course.oldPrice = body.oldPrice === null ? null : v.asNumber(body.oldPrice, course.price);
  }
  if (body.subject !== undefined) {
    course.subject = v.oneOf(body.subject, siteConfig.subjectKeys, 'Choose the subject.', 'INVALID_SUBJECT');
  }
  if (body.grade !== undefined) {
    course.grade = v.oneOf(body.grade, siteConfig.gradeKeys, 'Choose the grade level.', 'INVALID_GRADE');
  }
  if (body.image !== undefined) {
    const stored = media.storeImageInput(body.image, 'covers');
    if (stored) course.image = stored;
  }
  if (body.outcomes !== undefined) course.outcomes = v.asStringArray(body.outcomes);
  if (body.requirements !== undefined) course.requirements = v.asStringArray(body.requirements);
  if (body.published !== undefined) course.published = Boolean(body.published);
  if (body.chapters !== undefined) {
    course.chapters = normalizeChapters(body.chapters);
    const minutes = course.chapters.reduce(
      (sum, chapter) => sum + chapter.lessons.reduce((inner, lesson) => inner + lesson.duration, 0),
      0
    );
    course.hours = Math.max(1, Math.round(minutes / 60));
  }

  await course.save();
  res.json({ data: publicCourse(course, { unlocked: true }) });
}

// DELETE /api/courses/:id
async function remove(req, res) {
  const viewer = req.user;
  const teacherProfile = await loadTeacherProfile(viewer);
  const course = await findCourse(req.params.id);
  if (!course) throw ApiError.notFound('This course does not exist.', 'COURSE_NOT_FOUND');
  assertCanManage(viewer, teacherProfile, course);
  await Course.deleteOne({ _id: course._id });
  res.json({ data: { ok: true, deleted: course.slug } });
}

module.exports = { list, get, create, update, remove, findCourse, normalizeChapters };
