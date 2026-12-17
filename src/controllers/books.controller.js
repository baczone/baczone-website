'use strict';

const Book = require('../models/Book');
const ApiError = require('../utils/ApiError');
const { publicBook } = require('../utils/serialize');
const v = require('../utils/validate');

// GET /api/books
async function list(req, res) {
  const query = req.query || {};
  const filter = { published: true };
  if (query.grade) filter.grade = String(query.grade);
  if (query.subject) filter.subject = String(query.subject);
  if (query.teacher || query.teacherId) filter.teacherId = String(query.teacher || query.teacherId);
  const books = await Book.find(filter).sort({ createdAt: 1, _id: 1 }).limit(500).lean();
  const search = v.asString(query.query || query.q).toLowerCase();
  const filtered = search
    ? books.filter((book) => [book.title, book.description, book.subject].join(' ').toLowerCase().includes(search))
    : books;
  res.json({ data: filtered.map(publicBook) });
}

// GET /api/books/:id
async function get(req, res) {
  const key = String(req.params.id || '');
  let book = await Book.findOne({ slug: key });
  if (!book && /^[a-f0-9]{24}$/i.test(key)) book = await Book.findById(key);
  if (!book) throw ApiError.notFound('This book does not exist.', 'BOOK_NOT_FOUND');
  res.json({ data: publicBook(book) });
}

module.exports = { list, get };
