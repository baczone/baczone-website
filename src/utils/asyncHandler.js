'use strict';

// بيمسك أي خطأ داخل async route ويبعته لـ errorHandler
module.exports = function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
