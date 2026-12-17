'use strict';

const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    duration: { type: Number, default: 0 }, // minutes
    free: { type: Boolean, default: false },
  },
  { _id: false }
);

const chapterSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    poster: { type: String, default: '' },
    // فيديو الشهر التعريفي: برومو عام، بيتعرض للكل
    videoUrl: { type: String, default: '' },
    lessons: { type: [lessonSchema], default: [] },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    city: { type: String, default: '' },
    rating: { type: Number, default: 5 },
    text: { type: String, default: '' },
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    // public teacher id (Teacher.slug) — same value the front end compares against
    teacherId: { type: String, required: true, index: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null },
    grade: { type: String, required: true, index: true },
    subject: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    arabicTitle: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    price: { type: Number, default: 0, min: 0 },
    oldPrice: { type: Number, default: null },
    hours: { type: Number, default: 0 },
    image: { type: String, default: '' },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    outcomes: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    chapters: { type: [chapterSchema], default: [] },
    reviews: { type: [reviewSchema], default: [] },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

courseSchema.index({ grade: 1, subject: 1, published: 1 });

courseSchema.statics.totalMinutes = function totalMinutes(chapters) {
  return (chapters || []).reduce(
    (sum, chapter) => sum + (chapter.lessons || []).reduce((inner, lesson) => inner + (Number(lesson.duration) || 0), 0),
    0
  );
};

module.exports = mongoose.model('Course', courseSchema);
