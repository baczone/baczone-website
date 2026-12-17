'use strict';

const Teacher = require('../models/Teacher');
const Course = require('../models/Course');
const ApiError = require('../utils/ApiError');
const { publicTeacher, publicCourse } = require('../utils/serialize');

// GET /api/teachers
async function list(req, res) {
  const query = req.query || {};
  const filter = { status: { $ne: 'suspended' } };
  if (query.subject) filter.subject = String(query.subject);
  if (query.grade) filter.grades = String(query.grade);
  const teachers = await Teacher.find(filter).sort({ createdAt: 1, _id: 1 }).limit(300).lean();
  res.json({ data: teachers.map(publicTeacher) });
}

// GET /api/teachers/:slug  (بيجيب المدرس وكورساته)
async function get(req, res) {
  const teacher = await Teacher.findOne({ slug: String(req.params.slug || '') }).lean();
  if (!teacher) throw ApiError.notFound('This teacher does not exist.', 'TEACHER_NOT_FOUND');
  const courses = await Course.find({ teacherId: teacher.slug, published: true }).lean();
  res.json({
    data: {
      teacher: publicTeacher(teacher),
      courses: courses.map((course) => publicCourse(course, { unlocked: false })),
    },
  });
}

// GET /api/teacher/courses — كورسات المدرس المسجل دخول (لوحة التحكم)
async function mine(req, res) {
  const teacher = req.teacherProfile;
  const courses = await Course.find({ teacherId: teacher.slug }).sort({ createdAt: 1 }).lean();
  res.json({ data: courses.map((course) => publicCourse(course, { unlocked: true })) });
}

module.exports = { list, get, mine };
