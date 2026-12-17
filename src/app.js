'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');
const siteConfig = require('./config/site');

function parseOrigins(raw) {
  const value = String(raw || '').trim();
  if (!value || value === '*') return '*';
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function createApp() {
  const app = express();
  const allowedOrigins = parseOrigins(env.CORS_ORIGINS);

  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use(
    helmet({
      // الواجهة على دومين تاني (Vercel) وبتعرض صور من هنا، فلازم cross-origin
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  // CORS: لو CORS_ORIGINS=* بنرد نفس الـ Origin عشان الكوكيز/الكريدنشيالز تشتغل
  app.use(
    cors({
      origin: function origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins === '*') return callback(null, origin);
        if (allowedOrigins.includes(origin)) return callback(null, origin);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Auth-Token'],
      maxAge: 600,
    })
  );

  // صور الأغلفة بتوصل كـ data URL، فمحتاجين ليمت أكبر من الافتراضي
  app.use(express.json({ limit: env.JSON_LIMIT }));
  app.use(express.urlencoded({ extended: false, limit: env.JSON_LIMIT }));

  if (env.LOG_REQUESTS && env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/', (req, res) => {
    res.json({
      name: siteConfig.site.name + ' API',
      status: 'running',
      version: require('../package.json').version,
      endpoints: '/api/health, /api/bootstrap, /api/auth/*, /api/courses, /api/cart, /api/orders',
    });
  });

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  app.locals.routeTable = listRoutes(app);
  return app;
}

// ---------- جدول الراوتس (بيستخدمه npm run routes والاختبارات) ----------
function joinPath(prefix, path) {
  const left = String(prefix || '').replace(/\/+$/, '');
  const right = String(path || '').replace(/\/+$/, '');
  if (!left && !right) return '/';
  return (left + (right.startsWith('/') ? right : '/' + right)) || '/';
}

function mountPathFromRegexp(regexp) {
  if (!regexp || !regexp.source) return '';
  let source = regexp.source;
  source = source.replace(/^\^/, '');
  source = source.replace(/\\\/\?\(\?=\\\/\|\$\)$/, '');
  source = source.replace(/\/\?\(\?=\\\/\|\$\)/, '');
  source = source.replace(/\\\//g, '/');
  source = source.replace(/\$$/, '');
  source = source.replace(/\(\?:\\\/\|\$\)/g, '');
  return source === '/' ? '' : source;
}

function listRoutes(app) {
  const found = [];
  const walk = (stack, prefix) => {
    (stack || []).forEach((layer) => {
      if (layer.route) {
        const path = joinPath(prefix, layer.route.path);
        Object.keys(layer.route.methods || {}).forEach((method) => {
          if (layer.route.methods[method]) {
            found.push({ method: method.toUpperCase(), path: path });
          }
        });
        return;
      }
      if (layer.name === 'router' && layer.handle && layer.handle.stack) {
        walk(layer.handle.stack, joinPath(prefix, mountPathFromRegexp(layer.regexp)));
      }
    });
  };
  walk(app._router ? app._router.stack : [], '');
  const seen = new Set();
  return found.filter((route) => {
    const key = route.method + ' ' + route.path;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { createApp, listRoutes };
