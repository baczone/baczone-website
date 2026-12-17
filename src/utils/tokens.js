'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, name: user.name, email: user.email },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN, issuer: 'baczone-api' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET, { issuer: 'baczone-api' });
  } catch (error) {
    return null;
  }
}

module.exports = { signToken, verifyToken };
