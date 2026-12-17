'use strict';

// =====================================================================
// npm test
//  1) فحص صيغة كل ملفات JS (node --check)
//  2) التأكد إن كل راوت بتنادي عليه الواجهة الأمامية موجود
//  3) اختبار حقيقي على MongoDB: تسجيل، دخول، سلة، أوردر، فتح الكورس بعد الدفع،
//     بوابة المدرس، الأغلفة، وبطاقة الرقم القومي.
//     لو مفيش MongoDB شغالة، الخطوات 1 و 2 بتشتغل وباقي الاختبارات بتتقفل برسالة.
// =====================================================================

process.env.NODE_ENV = 'test';

const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const env = require('../src/config/env');

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      return result.then(
        () => {
          passed += 1;
          console.log('  \u2714 ' + name);
        },
        (error) => {
          failures.push({ name, error });
          console.log('  \u2718 ' + name + '  ->  ' + (error && error.message));
        }
      );
    }
    passed += 1;
    console.log('  \u2714 ' + name);
    return Promise.resolve();
  } catch (error) {
    failures.push({ name, error });
    console.log('  \u2718 ' + name + '  ->  ' + (error && error.message));
    return Promise.resolve();
  }
}

function walkJsFiles(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJsFiles(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  });
  return out;
}

function normalizePath(value) {
  return String(value || '')
    .replace(/\/+$/, '')
    .replace(/:[A-Za-z0-9_]+/g, ':param');
}

// ---------------------- 1) فحص الصيغة ----------------------
function phaseSyntax() {
  console.log('\n[1/3] فحص صيغة الملفات (node --check)');
  const files = ['src', 'scripts', 'tests'].reduce((all, folder) => walkJsFiles(path.join(ROOT, folder), all), []);
  files.push(path.join(ROOT, 'package.json'));
  let checked = 0;
  files.forEach((file) => {
    if (file.endsWith('.json')) {
      JSON.parse(fs.readFileSync(file, 'utf8'));
      checked += 1;
      return;
    }
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.strictEqual(result.status, 0, path.relative(ROOT, file) + ': ' + (result.stderr || '').split('\n')[0]);
    checked += 1;
  });
  console.log('  \u2714 ' + checked + ' ملف سليم');
}

// ---------------------- 2) عقد الواجهة الأمامية ----------------------
function phaseContract() {
  console.log('\n[2/3] عقد الواجهة الأمامية (كل مسار بيناديه الموقع)');
  const { createApp, listRoutes } = require('../src/app');
  const { FRONTEND_CONTRACT } = require('../src/routes/contract');
  const table = listRoutes(createApp());
  const available = new Set(table.map((route) => route.method + ' ' + normalizePath(route.path)));
  const missing = FRONTEND_CONTRACT.filter((entry) => !available.has(entry[0] + ' ' + normalizePath(entry[1])));
  assert.strictEqual(missing.length, 0, 'ناقص: ' + missing.map((entry) => entry[0] + ' ' + entry[1]).join(', '));
  console.log('  \u2714 ' + FRONTEND_CONTRACT.length + ' طلب موجود في ' + table.length + ' راوت');
}

// ---------------------- 3) اختبار حقيقي على MongoDB ----------------------
function testDatabaseUri() {
  if (process.env.MONGODB_URI_TEST) return process.env.MONGODB_URI_TEST;
  const uri = env.MONGODB_URI;
  return uri.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
}

async function phaseIntegration() {
  console.log('\n[3/3] اختبار السيرفر على MongoDB حقيقية');
  const mongoose = require('mongoose');
  const testUri = testDatabaseUri();

  const canConnect = await (async () => {
    try {
      await mongoose.connect(testUri, { serverSelectionTimeoutMS: 4000 });
      return true;
    } catch (error) {
      console.log('  (تخطي) مش قادر أوصل لـ ' + testUri);
      console.log('  شغّل MongoDB الأول وبعدها: npm test');
      return false;
    }
  })();

  if (!canConnect) return;

  await mongoose.connection.dropDatabase();

  const childEnv = Object.assign({}, process.env, { MONGODB_URI: testUri, NODE_ENV: 'test' });
  const seed = spawnSync(process.execPath, ['scripts/seed.js'], { cwd: ROOT, env: childEnv, encoding: 'utf8' });
  assert.strictEqual(seed.status, 0, 'seed فشل: ' + (seed.stderr || seed.stdout));
  await test('سكربت npm run seed بيشتغل ويكمّل', () => {
    assert.ok(/تم \u2714/.test(seed.stdout), 'مفيش رسالة نجاح من seed');
  });

  const { createApp } = require('../src/app');
  const app = createApp();
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const port = server.address().port;
  const base = 'http://127.0.0.1:' + port;

  async function api(method, route, options) {
    const opts = options || {};
    const headers = {};
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    if (opts.headers) Object.assign(headers, opts.headers);
    const response = await fetch(base + route, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (error) {
      json = null;
    }
    return { status: response.status, body: json, text, headers: response.headers };
  }

  const idCardsDir = path.join(ROOT, 'private', 'uploads', 'id-cards');
  const before = fs.existsSync(idCardsDir) ? fs.readdirSync(idCardsDir) : [];

  let studentToken = '';
  let teacherToken = '';
  let adminToken = '';
  let orderNumber = '';
  let createdCourseSlug = '';
  let paidCourse = 'arabic-grammar-morphology-1';

  await test('GET /api/health بيرد ok والداتابيز متصلة', async () => {
    const response = await api('GET', '/api/health');
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.data.status, 'ok');
    assert.strictEqual(response.body.data.db, 'connected');
  });

  await test('GET /api/bootstrap (زائر) بيرجع الكتالوج كامل', async () => {
    const response = await api('GET', '/api/bootstrap');
    assert.strictEqual(response.status, 200);
    const data = response.body.data;
    assert.strictEqual(data.courses.length, 37, 'عدد الكورسات');
    assert.strictEqual(data.teachers.length, 36, 'عدد المدرسين');
    assert.strictEqual(data.books.length, 36, 'عدد الكتب');
    assert.strictEqual(Object.keys(data.grades).length, 3);
    assert.strictEqual(Object.keys(data.subjects).length, 6);
    assert.strictEqual(data.governorates.length, 27);
    assert.strictEqual(data.user, null);
    assert.strictEqual(data.cart, null);
    assert.strictEqual(data.site.coupon.code, 'THANAWYA2026');
    assert.strictEqual(data.deliveryFee, 35);
  });

  await test('زائر مش بياخد فيديوهات الدروس المدفوعة', async () => {
    const response = await api('GET', '/api/bootstrap');
    const course = response.body.data.courses.find((entry) => entry.id === paidCourse);
    assert.ok(course, 'الكورس موجود');
    const lessons = course.chapters.flatMap((chapter) => chapter.lessons);
    const locked = lessons.filter((lesson) => lesson.locked);
    assert.ok(locked.length > 0, 'فيه دروس مقفولة');
    locked.forEach((lesson) => assert.strictEqual(lesson.videoUrl, '', 'الدرس المقفول مالوش رابط فيديو'));
    const free = lessons.find((lesson) => lesson.free);
    assert.ok(free && !free.locked && free.videoUrl, 'الدرس المجاني مفتوح وفيه فيديو');
    assert.ok(course.chapters[0].videoUrl, 'فيديو الشهر التعريفي عام');
  });

  await test('POST /api/auth/login (طالب) بيرجع توكن ودور student', async () => {
    const response = await api('POST', '/api/auth/login', {
      body: { email: 'student@baczone.test', password: 'Student123' },
    });
    assert.strictEqual(response.status, 200);
    assert.ok(response.body.token, 'توكن');
    assert.strictEqual(response.body.user.role, 'student');
    assert.ok(response.body.user.id, 'id المستخدم');
    studentToken = response.body.token;
  });

  await test('باسورد غلط بيرجع 401 برسالة مفهومة', async () => {
    const response = await api('POST', '/api/auth/login', {
      body: { email: 'student@baczone.test', password: 'wrong-password' },
    });
    assert.strictEqual(response.status, 401);
    assert.ok(response.body.error.message);
  });

  await test('السلة: إضافة كورس (450) من غير رسوم توصيل', async () => {
    const response = await api('POST', '/api/cart/items', {
      token: studentToken,
      body: { type: 'course', slug: paidCourse, qty: 1 },
    });
    assert.strictEqual(response.status, 200);
    const cart = response.body.data;
    assert.strictEqual(cart.count, 1);
    assert.strictEqual(cart.subtotal, 450);
    assert.strictEqual(cart.delivery, 0);
    assert.strictEqual(cart.total, 450);
  });

  await test('السلة: إضافة كتاب بيضيف 35 جنيه توصيل', async () => {
    const response = await api('POST', '/api/cart/items', {
      token: studentToken,
      body: { type: 'book', slug: 'al-manar-arabic-1', qty: 1 },
    });
    const cart = response.body.data;
    assert.strictEqual(cart.items.length, 2);
    assert.strictEqual(cart.subtotal, 450 + 210);
    assert.strictEqual(cart.delivery, 35);
    assert.strictEqual(cart.total, 695);
  });

  await test('السلة: كوبون THANAWYA2026 بيخصم 50 جنيه', async () => {
    const response = await api('POST', '/api/cart/coupon', { token: studentToken, body: { code: 'thanawya2026' } });
    assert.strictEqual(response.status, 200);
    const cart = response.body.data;
    assert.strictEqual(cart.couponAccepted, true);
    assert.strictEqual(cart.couponCode, 'THANAWYA2026');
    assert.strictEqual(cart.discount, 50);
    assert.strictEqual(cart.total, 645);
  });

  await test('السلة: كوبون غلط بيرجع 400', async () => {
    const response = await api('POST', '/api/cart/coupon', { token: studentToken, body: { code: 'NOPE2026' } });
    assert.strictEqual(response.status, 400);
    assert.ok(/valid coupon/i.test(response.body.error.message));
  });

  await test('السلة: تعديل كمية الكتاب (PATCH) بيعيد الحساب', async () => {
    const response = await api('PATCH', '/api/cart/items/book/al-manar-arabic-1', {
      token: studentToken,
      body: { qty: 3 },
    });
    const cart = response.body.data;
    assert.strictEqual(cart.count, 4);
    assert.strictEqual(cart.subtotal, 450 + 210 * 3);
    assert.strictEqual(cart.total, 450 + 630 - 50 + 35);
  });

  await test('السلة: كمية الكورس دايمًا 1', async () => {
    const response = await api('PATCH', '/api/cart/items/course/' + paidCourse, {
      token: studentToken,
      body: { qty: 5 },
    });
    const item = response.body.data.items.find((entry) => entry.type === 'course');
    assert.strictEqual(item.qty, 1);
  });

  await test('السلة: حذف الكتاب', async () => {
    const response = await api('DELETE', '/api/cart/items/book/al-manar-arabic-1', { token: studentToken });
    const cart = response.body.data;
    assert.strictEqual(cart.items.length, 1);
    assert.strictEqual(cart.delivery, 0);
    assert.strictEqual(cart.total, 400);
  });

  await test('السلة: عنصر مش موجود بيرجع 404', async () => {
    const response = await api('POST', '/api/cart/items', {
      token: studentToken,
      body: { type: 'course', slug: 'no-such-course' },
    });
    assert.strictEqual(response.status, 404);
  });

  await test('السلة: من غير توكن 401', async () => {
    const response = await api('GET', '/api/cart');
    assert.strictEqual(response.status, 401);
  });

  await test('POST /api/orders بينشئ أوردر وياخد رقم وكود دفع', async () => {
    const response = await api('POST', '/api/orders', {
      token: studentToken,
      body: {
        items: [{ type: 'course', slug: paidCourse, qty: 1 }],
        couponCode: 'THANAWYA2026',
        paymentMethod: 'fawry',
        shippingAddress: {
          name: 'Mohamed Mansour',
          phone: '01033159894',
          governorate: 'Dakahlia',
          city: 'Mansoura',
          street: 'El Gomhoria street 12',
          building: '',
          notes: '',
        },
      },
    });
    assert.strictEqual(response.status, 201);
    const order = response.body.data;
    assert.ok(/^BZ-\d{4}-\d{4}$/.test(order.orderNumber), 'شكل رقم الأوردر: ' + order.orderNumber);
    assert.strictEqual(order.status, 'pending');
    assert.ok(/^\d{10}$/.test(String(order.paymentRef)), 'كود فوري 10 أرقام');
    assert.strictEqual(order.total, 400);
    orderNumber = order.orderNumber;
  });

  await test('بعد الأوردر السلة بتتفضى', async () => {
    const response = await api('GET', '/api/cart', { token: studentToken });
    assert.strictEqual(response.body.data.items.length, 0);
    assert.strictEqual(response.body.data.total, 0);
  });

  await test('قبل الدفع الكورس لسه مقفول', async () => {
    const response = await api('GET', '/api/bootstrap', { token: studentToken });
    const course = response.body.data.courses.find((entry) => entry.id === paidCourse);
    const locked = course.chapters.flatMap((chapter) => chapter.lessons).filter((lesson) => lesson.locked);
    assert.ok(locked.length > 0, 'لسه فيه دروس مقفولة');
  });

  await test('npm run mark-paid بيعلم الأوردر مدفوع', () => {
    const result = spawnSync(process.execPath, ['scripts/mark-paid.js', orderNumber], {
      cwd: ROOT,
      env: childEnv,
      encoding: 'utf8',
    });
    assert.strictEqual(result.status, 0, result.stderr || result.stdout);
    assert.ok(result.stdout.includes(orderNumber), 'الأمر طبع رقم الأوردر');
  });

  await test('بعد الدفع كل دروس الكورس بتتفتح وبيظهر رابط الفيديو', async () => {
    const response = await api('GET', '/api/bootstrap', { token: studentToken });
    const course = response.body.data.courses.find((entry) => entry.id === paidCourse);
    const lessons = course.chapters.flatMap((chapter) => chapter.lessons);
    assert.ok(lessons.every((lesson) => lesson.locked === false), 'كل الدروس مفتوحة');
    assert.ok(lessons.every((lesson) => lesson.videoUrl), 'كل الدروس فيها رابط فيديو');
  });

  await test('كورس تاني لسه مقفول (الوصول لكورس واحد بس)', async () => {
    const response = await api('GET', '/api/bootstrap', { token: studentToken });
    const other = response.body.data.courses.find((entry) => entry.id === 'organic-chemistry-reactions');
    assert.ok(other.chapters.flatMap((chapter) => chapter.lessons).some((lesson) => lesson.locked), 'لسه مقفول');
  });

  await test('GET /api/orders بيرجع أوردرات الطالب', async () => {
    const response = await api('GET', '/api/orders', { token: studentToken });
    assert.strictEqual(response.status, 200);
    assert.ok(response.body.data.some((order) => order.orderNumber === orderNumber));
  });

  await test('دخول المدرس و GET /api/auth/me بيرجع بيانات المدرس', async () => {
    const login = await api('POST', '/api/auth/login', {
      body: { email: 'teacher@baczone.test', password: 'Teacher123' },
    });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.body.user.role, 'teacher');
    teacherToken = login.body.token;

    const me = await api('GET', '/api/auth/me', { token: teacherToken });
    assert.strictEqual(me.status, 200);
    assert.ok(me.body.teacher, 'الرد فيه teacher');
    assert.strictEqual(me.body.teacher.slug, 'mahmoud-shaker');
    assert.ok(me.body.teacher.name);
    assert.ok(me.body.teacher.subject);
  });

  await test('المدرس بينشر كورس جديد (POST /api/courses)', async () => {
    const response = await api('POST', '/api/courses', {
      token: teacherToken,
      body: {
        title: 'Test Course From Portal',
        subtitle: 'كورس تجريبي',
        grade: 'third',
        subject: 'Arabic',
        price: 500,
        image: '/image/image-grade-3.jpg',
        published: true,
        chapters: [
          {
            title: 'Month 1',
            description: '',
            poster: '',
            videoUrl: 'https://example.com/intro.mp4',
            lessons: [
              { title: 'Lesson one', videoUrl: 'https://example.com/1.mp4', duration: 20, free: true },
              { title: 'Lesson two', videoUrl: 'https://example.com/2.mp4', duration: 30, free: false },
            ],
          },
        ],
      },
    });
    assert.strictEqual(response.status, 201);
    const course = response.body.data;
    assert.strictEqual(course.teacherId, 'mahmoud-shaker');
    assert.ok(course.id, 'id الكورس');
    assert.strictEqual(course.price, 500);
    assert.strictEqual(course.chapters.length, 1);
    createdCourseSlug = course.id;
  });

  await test('الكورس الجديد بيظهر في /api/bootstrap', async () => {
    const response = await api('GET', '/api/bootstrap');
    const course = response.body.data.courses.find((entry) => entry.id === createdCourseSlug);
    assert.ok(course, 'الكورس موجود في الكتالوج');
    assert.strictEqual(course.chapters[0].lessons.length, 2);
  });

  await test('المدرس بيعدل كورسه (PATCH) والتعديل بيتحفظ', async () => {
    const response = await api('PATCH', '/api/courses/' + createdCourseSlug, {
      token: teacherToken,
      body: { title: 'Test Course Renamed', price: 550 },
    });
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.data.title, 'Test Course Renamed');
    assert.strictEqual(response.body.data.price, 550);
  });

  await test('الطالب مش مسموح له ينشر كورس (403)', async () => {
    const response = await api('POST', '/api/courses', {
      token: studentToken,
      body: { title: 'Nope', grade: 'first', subject: 'Arabic', price: 10 },
    });
    assert.strictEqual(response.status, 403);
  });

  await test('مدرس تاني مش مسموح له يعدل كورس مش بتاعه (403)', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';
    const register = await api('POST', '/api/auth/register-teacher', {
      body: {
        name: 'Other Teacher',
        email: 'other.teacher@baczone.test',
        phone: '01000000009',
        password: 'Other1234',
        age: 30,
        gradeTaught: 'first',
        subject: 'Maths',
        idCardPhoto: png,
      },
    });
    assert.strictEqual(register.status, 201);
    assert.strictEqual(register.body.user.role, 'teacher');
    const otherToken = register.body.token;
    const response = await api('PATCH', '/api/courses/' + createdCourseSlug, {
      token: otherToken,
      body: { title: 'Hijacked' },
    });
    assert.strictEqual(response.status, 403);
  });

  await test('تسجيل مدرس جديد بيحفظ بطاقة الرقم القومي في مجلد private', async () => {
    const after = fs.readdirSync(idCardsDir);
    const added = after.filter((name) => !before.includes(name));
    assert.ok(added.length > 0, 'الملف اتخزن في private/uploads/id-cards');
    const absolute = path.join(idCardsDir, added[0]);
    assert.ok(fs.statSync(absolute).size > 0, 'الملف مش فاضي');
  });

  await test('بطاقة الرقم القومي مش متاحة على أي رابط عام', async () => {
    const files = fs.readdirSync(idCardsDir);
    const response = await api('GET', '/api/media/id-cards/' + files[0]);
    assert.strictEqual(response.status, 404);
  });

  await test('الأدمن بس اللي يفتح بطاقة الرقم القومي', async () => {
    const denied = await api('GET', '/api/admin/teachers/mahmoud-shaker/id-card', { token: studentToken });
    assert.strictEqual(denied.status, 403);

    const login = await api('POST', '/api/auth/login', {
      body: { email: 'admin@baczone.test', password: 'Admin12345' },
    });
    assert.strictEqual(login.status, 200);
    adminToken = login.body.token;

    const list = await api('GET', '/api/admin/teachers', { token: adminToken });
    assert.strictEqual(list.status, 200);
    assert.ok(list.body.data.some((teacher) => teacher.slug === 'other-teacher'));
  });

  await test('الأدمن يقدر يعلم أوردر مدفوع عن طريق الـ API', async () => {
    const response = await api('POST', '/api/admin/orders/' + orderNumber + '/mark-paid', { token: adminToken });
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.data.order.status, 'paid');
    assert.strictEqual(response.body.data.changed, false, 'كان مدفوع من السكربت قبل كده');
  });

  await test('تسجيل طالب جديد ودخول بيه', async () => {
    const register = await api('POST', '/api/auth/register', {
      body: {
        name: 'New Student',
        email: 'new.student@baczone.test',
        phone: '01100000009',
        password: 'NewStudent1',
        grade: 'second',
      },
    });
    assert.strictEqual(register.status, 201);
    assert.ok(register.body.token);
    const login = await api('POST', '/api/auth/login', {
      body: { email: 'new.student@baczone.test', password: 'NewStudent1' },
    });
    assert.strictEqual(login.status, 200);
  });

  await test('إيميل مكرر بيرجع 409', async () => {
    const response = await api('POST', '/api/auth/register', {
      body: {
        name: 'Copy Cat',
        email: 'new.student@baczone.test',
        phone: '01100000010',
        password: 'NewStudent1',
        grade: 'second',
      },
    });
    assert.strictEqual(response.status, 409);
  });

  await test('بيانات ناقصة في التسجيل بترجع 400 برسالة واضحة', async () => {
    const response = await api('POST', '/api/auth/register', {
      body: { name: 'A', email: 'not-an-email', phone: '123', password: 'short' },
    });
    assert.strictEqual(response.status, 400);
    assert.ok(response.body.error.message);
  });

  await test('GET /api/courses/:id لكورس مش موجود بيرجع 404', async () => {
    const response = await api('GET', '/api/courses/does-not-exist');
    assert.strictEqual(response.status, 404);
    assert.ok(response.body.error.message);
  });

  await test('راوت مش موجود بيرجع 404 بنفس شكل الخطأ', async () => {
    const response = await api('GET', '/api/not-a-route');
    assert.strictEqual(response.status, 404);
    assert.strictEqual(response.body.error.code, 'NOT_FOUND');
  });

  await test('CORS بيسمح لدومين الواجهة (Vercel)', async () => {
    const response = await api('OPTIONS', '/api/bootstrap', {
      headers: {
        Origin: 'https://baczone-react.vercel.app',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      },
    });
    assert.ok(response.status === 200 || response.status === 204, 'preflight status ' + response.status);
    assert.strictEqual(
      response.headers.get('access-control-allow-origin'),
      'https://baczone-react.vercel.app'
    );
  });

  await test('المدرس بيمسح كورسه (DELETE)', async () => {
    const response = await api('DELETE', '/api/courses/' + createdCourseSlug, { token: teacherToken });
    assert.strictEqual(response.status, 200);
    const bootstrap = await api('GET', '/api/bootstrap');
    assert.ok(!bootstrap.body.data.courses.some((course) => course.id === createdCourseSlug), 'اتشال من الكتالوج');
  });

  // تنظيف
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  fs.readdirSync(idCardsDir).forEach((name) => {
    if (!before.includes(name)) fs.unlinkSync(path.join(idCardsDir, name));
  });
}

(async function main() {
  console.log('\nBacZone API — اختبارات');
  phaseSyntax();
  phaseContract();
  await phaseIntegration();

  console.log('\n----------------------------------------');
  if (failures.length) {
    console.log('فشل ' + failures.length + ' اختبار من ' + (passed + failures.length) + ':');
    failures.forEach((failure) => console.log('  - ' + failure.name + ': ' + (failure.error && failure.error.message)));
    process.exit(1);
  }
  console.log('كل الاختبارات نجحت: ' + passed + ' ✔');
  console.log('----------------------------------------\n');
  process.exit(0);
})().catch((error) => {
  console.error('\n[test] خطأ غير متوقع: ' + (error && error.stack ? error.stack : error));
  process.exit(1);
});
