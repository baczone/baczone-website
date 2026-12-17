'use strict';

const Teacher = require('../models/Teacher');
const ApiError = require('../utils/ApiError');
const media = require('../utils/media');
const { publicOrder, publicTeacher } = require('../utils/serialize');
const orderService = require('../services/order.service');

// POST /api/admin/orders/:orderNumber/mark-paid
async function markPaid(req, res) {
  const result = await orderService.markOrderPaid(req.params.orderNumber, 'admin:' + req.user.email);
  res.json({ data: { order: publicOrder(result.order), changed: result.changed } });
}

// GET /api/admin/teachers
async function listTeachers(req, res) {
  const filter = {};
  if (req.query && req.query.status) filter.status = String(req.query.status);
  const teachers = await Teacher.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({
    data: teachers.map((teacher) => {
      const payload = publicTeacher(teacher);
      payload.status = teacher.status;
      payload.hasIdCard = Boolean(teacher.idCardPath);
      return payload;
    }),
  });
}

// GET /api/admin/teachers/:slug/id-card — الملف نفسه (مش متاح على أي رابط عام)
async function idCard(req, res) {
  const teacher = await Teacher.findOne({ slug: String(req.params.slug || '') }).select('+idCardPath');
  if (!teacher) throw ApiError.notFound('This teacher does not exist.', 'TEACHER_NOT_FOUND');
  if (!teacher.idCardPath) throw ApiError.notFound('No ID card uploaded for this teacher.', 'NO_ID_CARD');
  const absolute = media.resolveUploadFile(teacher.idCardPath);
  if (!absolute) throw ApiError.notFound('The ID card file is missing on disk.', 'ID_CARD_FILE_MISSING');
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(absolute);
}

module.exports = { markPaid, listTeachers, idCard };
