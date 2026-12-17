'use strict';

const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

async function connect(uri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
    });
    return mongoose.connection;
  } catch (error) {
    const hint = [
      '',
      'مش قادر أوصل لقاعدة البيانات MongoDB.',
      'اتأكد من حاجتين:',
      '  1) إن MongoDB شغالة على جهازك (خدمة MongoDB Server في Windows).',
      '  2) إن السطر MONGODB_URI في ملف .env صح: mongodb://127.0.0.1:27017/baczone',
      '',
      'تفاصيل الخطأ: ' + error.message,
      '',
    ].join('\n');
    const wrapped = new Error(hint);
    wrapped.cause = error;
    throw wrapped;
  }
}

async function disconnect() {
  await mongoose.connection.close();
}

module.exports = { connect, disconnect, mongoose };
