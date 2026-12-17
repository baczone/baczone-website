'use strict';

const User = require('../models/User');
const Teacher = require('../models/Teacher');
const ApiError = require('../utils/ApiError');
const media = require('../utils/media');
const { signToken } = require('../utils/tokens');
const { publicUser, publicTeacher } = require('../utils/serialize');
const { uniqueSlug } = require('../utils/slug');
const siteConfig = require('../config/site');
const v = require('../utils/validate');

// POST /api/auth/register  (طالب)
async function register(req, res) {
  const body = req.body || {};
  const name = v.requireName(body.name);
  const email = v.requireEmail(body.email);
  const phone = v.requirePhone(body.phone);
  const password = v.requirePassword(body.password);
  const grade = v.oneOf(body.grade, siteConfig.gradeKeys, 'Choose your grade.', 'INVALID_GRADE');

  const existing = await User.findOne({ email: email });
  if (existing) throw ApiError.conflict('This email already has an account. Sign in instead.', 'EMAIL_TAKEN');

  const user = new User({ name: name, email: email, phone: phone, role: 'student', grade: grade });
  await user.setPassword(password);
  await user.save();

  const token = signToken(user);
  const payload = { token: token, user: publicUser(user) };
  res.status(201).json(Object.assign({ data: payload }, payload));
}

// POST /api/auth/register-teacher
async function registerTeacher(req, res) {
  const body = req.body || {};
  const name = v.requireName(body.name);
  const email = v.requireEmail(body.email);
  const phone = v.requirePhone(body.phone);
  const password = v.requirePassword(body.password);

  const age = Number(body.age);
  if (!Number.isFinite(age) || age < 18 || age > 80) {
    throw ApiError.badRequest('Enter your age (18 or older).', 'INVALID_AGE');
  }
  const gradeTaught = v.oneOf(body.gradeTaught, siteConfig.gradeKeys, 'Choose the grade you teach.', 'INVALID_GRADE');
  const subject = v.oneOf(body.subject, siteConfig.subjectKeys, 'Choose the subject you teach.', 'INVALID_SUBJECT');

  const idCardPhoto = v.asString(body.idCardPhoto);
  if (!idCardPhoto) throw ApiError.badRequest('Add a photo of your ID card.', 'MISSING_ID_CARD');
  if (!media.parseDataUrl(idCardPhoto)) {
    throw ApiError.badRequest('The ID card photo must be a PNG or JPG image.', 'INVALID_ID_CARD');
  }

  const existing = await User.findOne({ email: email });
  if (existing) throw ApiError.conflict('This email already has an account. Sign in instead.', 'EMAIL_TAKEN');

  // بطاقة الرقم القومي بتتخزن في private/uploads/id-cards ومش بتتعرض على أي رابط عام
  const idCardPath = media.savePrivateImage(idCardPhoto, 'idcards');

  const slug = await uniqueSlug(Teacher, name, 'teacher');
  const teacher = await Teacher.create({
    slug: slug,
    name: name,
    subject: subject,
    grades: [gradeTaught],
    age: age,
    idCardPath: idCardPath,
    idCardUploadedAt: new Date(),
    status: 'active',
  });

  const user = new User({
    name: name,
    email: email,
    phone: phone,
    role: 'teacher',
    grade: gradeTaught,
    teacher: teacher._id,
  });
  await user.setPassword(password);
  await user.save();

  teacher.user = user._id;
  await teacher.save();

  const token = signToken(user);
  const payload = { token: token, user: publicUser(user), teacher: publicTeacher(teacher) };
  res.status(201).json(Object.assign({ data: payload }, payload));
}

// POST /api/auth/login
async function login(req, res) {
  const body = req.body || {};
  const email = v.asString(body.email).toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) {
    throw ApiError.badRequest('Enter your email and password.', 'MISSING_CREDENTIALS');
  }
  const user = await User.findOne({ email: email }).select('+passwordHash');
  if (!user || !(await user.checkPassword(password))) {
    throw ApiError.unauthorized('Wrong email or password.', 'INVALID_CREDENTIALS');
  }
  if (user.role === 'teacher' && user.teacher) {
    const teacher = await Teacher.findById(user.teacher).lean();
    if (teacher && teacher.status === 'suspended') {
      throw ApiError.forbidden('This teacher account is suspended. Contact support.', 'TEACHER_SUSPENDED');
    }
  }
  const token = signToken(user);
  const payload = { token: token, user: publicUser(user) };
  res.json(Object.assign({ data: payload }, payload));
}

// POST /api/auth/logout — التوكن JWT مش متخزن على السيرفر، فالخروج بيتم في المتصفح
async function logout(req, res) {
  res.json({ data: { ok: true }, ok: true });
}

// GET /api/auth/me — الواجهة بتقرا teacher من الرد مباشرة
async function me(req, res) {
  let teacher = null;
  if (req.user.role === 'teacher' && req.user.teacher) {
    teacher = await Teacher.findById(req.user.teacher).lean();
  }
  const payload = { user: publicUser(req.user), teacher: publicTeacher(teacher) };
  res.json(Object.assign({ data: payload }, payload));
}

module.exports = { register, registerTeacher, login, logout, me };
