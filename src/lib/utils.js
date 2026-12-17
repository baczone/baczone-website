import { GRADES, SUBJECTS, TEACHERS, COURSES, BOOKS } from "../data.js";
import { assetUrl, subjectPlaceholder, DEFAULT_COVER, DEFAULT_AVATAR } from "./assets.js";

export function buildUrl(page, params) {
  const query = new URLSearchParams();
  Object.keys(params || {}).forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  const qs = query.toString();
  return qs ? page + "?" + qs : page;
}

export const formatNumber = (v) => Number(v).toLocaleString("en-US");
export const formatPrice = (v) => formatNumber(v) + " EGP";

export function paginate(items, page, perPage) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * perPage;
  return { items: items.slice(start, start + perPage), page: current, totalPages };
}

export const storage = {
  get(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      /* ignore */
    }
  },
};

const findById = (list, id) => list.find((x) => x.id === id) || null;
export const getTeacher = (id) => findById(TEACHERS, id);
export const getCourse = (id) => findById(COURSES, id);
export const getBook = (id) => findById(BOOKS, id);
export const coursesByTeacher = (id) => COURSES.filter((c) => c.teacherId === id);
export const booksByTeacher = (id) => BOOKS.filter((b) => b.teacherId === id);
export const hasFreeLesson = (course) => course.chapters.some((ch) => ch.lessons.some((l) => l.free));

function unique(list) {
  const seen = [];
  list.forEach((item) => {
    if (item && seen.indexOf(item) === -1) seen.push(item);
  });
  return seen;
}

// صور غلاف الكورس بالترتيب: صورة الكورس، وبعدين صورة الكتاب المرتبط،
// وبعدين صورة افتراضية للمادة — عشان مفيش أيقونة صورة مكسورة.
export function coverCandidates(course) {
  if (!course) return [DEFAULT_COVER];
  const book = BOOKS.find((b) => b.companionCourseId === course.id);
  return unique([assetUrl(course.image), book ? assetUrl(book.image) : "", subjectPlaceholder(course.subject), DEFAULT_COVER]);
}

// صور المدرس: صورته، وبعدها صورة افتراضية.
export function avatarCandidates(teacher) {
  return unique([assetUrl(teacher && teacher.image), DEFAULT_AVATAR]);
}

// لو الباك-إند رجّع حاجات معلّمة بنعرضها، وإلا أول 4 عناصر عشان القسم ميفضلش فاضي.
export const featured = (list) => {
  const flagged = list.filter((i) => i.featured);
  return flagged.length ? flagged : list.slice(0, 4);
};

export const validGrade = (v) => (v && GRADES[v] ? v : null);
export const validSubject = (v) => (v && SUBJECTS[v] ? v : null);

function normalize(text) {
  return String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
export function matchesQuery(fields, query) {
  const q = normalize(query).trim();
  if (!q) return true;
  const haystack = normalize(fields.join(" "));
  return q.split(/\s+/).every((w) => haystack.indexOf(w) !== -1);
}
export const sortableName = (name) => String(name).replace(/^(Mr|Ms|Mrs|Dr|Prof|Eng)\.\s*/i, "");

export function isEgyptianMobile(value) {
  const digits = String(value).replace(/[\s-]/g, "").replace(/^\+?20/, "0");
  return /^01[0125]\d{8}$/.test(digits);
}
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
