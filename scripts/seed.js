'use strict';

// =====================================================================
// npm run seed
// بيملا الداتابيز بنفس الكتالوج اللي الواجهة الأمامية بتعرضه:
// 36 مدرس، 37 كورس (شهور + دروس)، 36 كتاب، وحسابات تجريبية.
// تقدر تشغله أكتر من مرة — بيعيد بناء الكتالوج من الأول ويسيب المستخدمين.
// =====================================================================

const env = require('../src/config/env');
const { connect, disconnect, mongoose } = require('../src/db/connect');
const Teacher = require('../src/models/Teacher');
const Course = require('../src/models/Course');
const Book = require('../src/models/Book');
const User = require('../src/models/User');
const Order = require('../src/models/Order');
const Cart = require('../src/models/Cart');
const Counter = require('../src/models/Counter');
const catalogue = require('../seed/data/catalogue.json');

// فيديوهات تجريبية عامة — بدّلها بفيديوهاتك الحقيقية (يوتيوب أو mp4)
const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
];

function pickVideo(seed) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100000;
  }
  return SAMPLE_VIDEOS[hash % SAMPLE_VIDEOS.length];
}

function buildChapters(course) {
  return (course.chapters || []).map((chapter, chapterIndex) => ({
    title: chapter.title || 'Month ' + (chapterIndex + 1),
    description: chapter.description || '',
    poster: chapter.poster || '',
    // فيديو تعريفي للشهر — عام للكل
    videoUrl: pickVideo(course.id + '-intro-' + chapterIndex),
    lessons: (chapter.lessons || []).map((lesson, lessonIndex) => ({
      title: lesson.title,
      duration: Number(lesson.duration) || 0,
      free: Boolean(lesson.free),
      videoUrl: pickVideo(course.id + '-' + chapterIndex + '-' + lessonIndex),
    })),
  }));
}

async function seedCatalogue() {
  const teachers = catalogue.teachers.map((teacher) => ({
    slug: teacher.id,
    name: teacher.name,
    subject: teacher.subject,
    grades: teacher.grades || [],
    image: teacher.image || '',
    cover: teacher.cover || '',
    title: teacher.title || '',
    specialty: teacher.specialty || '',
    badge: teacher.badge || '',
    badgeIcon: teacher.badgeIcon || '',
    rating: Number(teacher.rating) || 0,
    reviews: Number(teacher.reviews) || 0,
    students: Number(teacher.students) || 0,
    experience: Number(teacher.experience) || 0,
    bio: teacher.bio || '',
    about: teacher.about || teacher.bio || '',
    highlights: teacher.highlights || [],
    tags: teacher.tags || [],
    passRate: Number(teacher.passRate) || 0,
    featured: Boolean(teacher.featured),
    timeline: teacher.timeline || [],
    status: 'active',
  }));

  const courses = catalogue.courses.map((course) => {
    const chapters = buildChapters(course);
    const minutes = chapters.reduce(
      (sum, chapter) => sum + chapter.lessons.reduce((inner, lesson) => inner + (Number(lesson.duration) || 0), 0),
      0
    );
    return {
      slug: course.id,
      teacherId: course.teacherId,
      grade: course.grade,
      subject: course.subject,
      title: course.title,
      arabicTitle: course.arabicTitle || '',
      subtitle: course.subtitle || course.title,
      price: Number(course.price) || 0,
      oldPrice: course.oldPrice === undefined ? null : course.oldPrice,
      hours: Number(course.hours) || Math.max(1, Math.round(minutes / 60)),
      image: course.image || '/image/image-grade-3.jpg',
      rating: Number(course.rating) || 0,
      reviewsCount: Number(course.reviewsCount) || 0,
      outcomes: course.outcomes || [],
      requirements: course.requirements || [],
      chapters: chapters,
      reviews: course.reviews || [],
      featured: Boolean(course.featured),
      published: true,
    };
  });

  const books = catalogue.books.map((book) => ({
    slug: book.id,
    teacherId: book.teacherId,
    grade: book.grade,
    subject: book.subject,
    title: book.title,
    pages: Number(book.pages) || 0,
    note: book.note || '',
    price: Number(book.price) || 0,
    oldPrice: book.oldPrice === undefined ? null : book.oldPrice,
    image: book.image || '',
    badge: book.badge || '',
    description: book.description || '',
    features: book.features || [],
    companionCourseId: book.companionCourseId || null,
    featured: Boolean(book.featured),
    published: true,
  }));

  await Promise.all([Teacher.deleteMany({ user: null }), Course.deleteMany({}), Book.deleteMany({})]);
  await Teacher.insertMany(teachers, { ordered: true });
  await Course.insertMany(courses, { ordered: true });
  await Book.insertMany(books, { ordered: true });

  return { teachers: teachers.length, courses: courses.length, books: books.length };
}

const DEMO_ACCOUNTS = [
  {
    name: 'BacZone Student',
    email: 'student@baczone.test',
    password: 'Student123',
    phone: '01000000001',
    role: 'student',
    grade: 'third',
    teacherSlug: null,
  },
  {
    name: 'Prof. Mahmoud Shaker',
    email: 'teacher@baczone.test',
    password: 'Teacher123',
    phone: '01000000002',
    role: 'teacher',
    grade: 'third',
    teacherSlug: 'mahmoud-shaker',
  },
  {
    name: 'BacZone Admin',
    email: 'admin@baczone.test',
    password: 'Admin12345',
    phone: '01000000003',
    role: 'admin',
    grade: null,
    teacherSlug: null,
  },
];

async function seedAccounts() {
  const created = [];
  for (const account of DEMO_ACCOUNTS) {
    const existing = await User.findOne({ email: account.email });
    if (existing) {
      created.push({ email: account.email, password: account.password, status: 'موجود بالفعل' });
      continue;
    }
    let teacherDoc = null;
    if (account.teacherSlug) {
      teacherDoc = await Teacher.findOne({ slug: account.teacherSlug });
    }
    const user = new User({
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
      grade: account.grade,
      teacher: teacherDoc ? teacherDoc._id : null,
    });
    await user.setPassword(account.password);
    await user.save();
    if (teacherDoc && !teacherDoc.user) {
      teacherDoc.user = user._id;
      await teacherDoc.save();
    }
    created.push({ email: account.email, password: account.password, status: 'اتعمل' });
  }
  return created;
}

async function main() {
  const fresh = process.argv.includes('--fresh');
  console.log('\n[seed] الاتصال بالداتابيز: ' + env.MONGODB_URI);
  await connect(env.MONGODB_URI);

  if (fresh) {
    await Promise.all([Order.deleteMany({}), Cart.deleteMany({}), Counter.deleteMany({})]);
    console.log('[seed] --fresh: مسحت الأوردرات والسلات والعدّاد.');
  }

  const counts = await seedCatalogue();
  const accounts = await seedAccounts();

  console.log('\n[seed] تم ✔');
  console.log('  المدرسين: ' + counts.teachers);
  console.log('  الكورسات: ' + counts.courses);
  console.log('  الكتب:    ' + counts.books);
  console.log('\n  حسابات تجريبية:');
  accounts.forEach((account) => {
    console.log('   - ' + account.email + '  /  ' + account.password + '   (' + account.status + ')');
  });
  console.log('\n  شغّل السيرفر بـ: npm start\n');

  await disconnect();
  await mongoose.connection.close().catch(() => {});
}

main().catch(async (error) => {
  console.error('\n[seed] فشل: ' + (error && error.message ? error.message : error) + '\n');
  await disconnect().catch(() => {});
  process.exit(1);
});
