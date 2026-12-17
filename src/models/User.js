'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['student', 'teacher', 'admin'];
const GRADES = ['first', 'second', 'third'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'student', index: true },
    grade: {
      type: String,
      default: null,
      validate: {
        validator: (value) => value === null || value === undefined || GRADES.includes(value),
        message: 'grade must be first, second or third',
      },
    },
    // filled in only for teacher accounts
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null, index: true },
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(String(plain), 10);
};

userSchema.methods.checkPassword = function checkPassword(plain) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(String(plain), this.passwordHash);
};

userSchema.statics.ROLES = ROLES;
userSchema.statics.GRADES = GRADES;

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.GRADES = GRADES;
