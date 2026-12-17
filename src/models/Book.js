'use strict';

const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    teacherId: { type: String, default: '', index: true },
    grade: { type: String, default: '' },
    subject: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    pages: { type: Number, default: 0 },
    note: { type: String, default: '' },
    price: { type: Number, default: 0, min: 0 },
    oldPrice: { type: Number, default: null },
    image: { type: String, default: '' },
    badge: { type: String, default: '' },
    description: { type: String, default: '' },
    features: { type: [String], default: [] },
    companionCourseId: { type: String, default: null },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Book', bookSchema);
