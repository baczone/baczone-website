'use strict';

const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema(
  { year: { type: String, default: '' }, title: { type: String, default: '' }, text: { type: String, default: '' } },
  { _id: false }
);

const teacherSchema = new mongoose.Schema(
  {
    // slug is the public id the front end uses everywhere (course.teacherId === teacher.slug)
    slug: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true },
    grades: { type: [String], default: [] },
    age: { type: Number, default: null },

    image: { type: String, default: '' },
    cover: { type: String, default: '' },
    title: { type: String, default: '' },
    specialty: { type: String, default: '' },
    badge: { type: String, default: '' },
    badgeIcon: { type: String, default: '' },
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    students: { type: Number, default: 0 },
    experience: { type: Number, default: 0 },
    bio: { type: String, default: '' },
    about: { type: String, default: '' },
    highlights: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    passRate: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    timeline: { type: [timelineSchema], default: [] },

    // بطاقة الرقم القومي: مسار داخلي في مجلد private فقط، مش بيتقدم للعامة أبدًا.
    idCardPath: { type: String, default: null, select: false },
    idCardUploadedAt: { type: Date, default: null, select: false },

    status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'active', index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Teacher', teacherSchema);
