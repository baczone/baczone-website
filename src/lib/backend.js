// =====================================================================
// backend.js — كل حاجة ليها علاقة بالسيرفر: البيانات، الدخول، حساب المدرس،
// والكورسات. كل الطلبات رايحة على الـ API بتاع BacZone (localhost:4000).
// =====================================================================
import { TEACHERS, COURSES, applyBootstrap, teacherFromApi, courseFromApi } from "../data.js";
import { request, getToken, setToken, clearToken } from "./api.js";
import { storage } from "./utils.js";
import * as Cart from "./cart.js";

const USER_KEY = "baczone-user";

export const DEFAULT_TEACHER_IMAGE = "/image/profile-3.jpg";
export const DEFAULT_COURSE_IMAGE = "/image/image-grade-3.jpg";

/** الباك-إند متوصل دايمًا — الموقع بيقرا منه. */
export const hasBackend = true;

export function resizeToBlob(file, max, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("image"))), "image/jpeg", quality);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => resolve(r.result);
    r.readAsDataURL(blob);
  });
}

function saveUser(user) {
  if (!user || !user.name) return null;
  const saved = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || "student",
    grade: user.grade || null,
    phone: user.phone || "",
  };
  storage.set(USER_KEY, saved);
  return saved;
}

export const currentUser = () => storage.get(USER_KEY, null);

/** بيجيب بيانات الموقع كلها من السيرفر قبل أول رسم للصفحة. */
export async function loadRemote() {
  try {
    const response = await request("/api/bootstrap");
    const data = response && response.data;
    if (!data) return false;
    applyBootstrap(data);
    if (data.user) {
      saveUser(data.user);
      Cart.hydrate(data.cart);
    } else if (getToken()) {
      // التوكن مش صالح خلاص — نشيله ونكمّل كزائر
      clearToken();
      storage.remove(USER_KEY);
      Cart.reset();
    } else {
      Cart.reset();
    }
    return true;
  } catch (error) {
    // السيرفر مش شغال: الموقع بيفضل شغال ببياناته المدمجة زي الأول
    Cart.reset();
    return false;
  }
}

export async function login(email, password) {
  const response = await request("/api/auth/login", { method: "POST", body: { email, password }, auth: false });
  setToken(response.token);
  const user = saveUser(response.user);
  await Cart.load().catch(() => {});
  return user;
}

export async function registerStudent({ name, email, phone, password, grade }) {
  const response = await request("/api/auth/register", {
    method: "POST",
    auth: false,
    body: { name, email, phone, password, grade },
  });
  setToken(response.token);
  const user = saveUser(response.user);
  await Cart.load().catch(() => {});
  return user;
}

export async function registerTeacher({ name, email, phone, password, age, grade, subject, idFile }) {
  let idCardPhoto = "";
  if (idFile) {
    try {
      idCardPhoto = await blobToDataUrl(await resizeToBlob(idFile, 1200, 0.75));
    } catch (error) {
      idCardPhoto = "";
    }
  }
  const response = await request("/api/auth/register-teacher", {
    method: "POST",
    auth: false,
    body: { name, email, phone, password, age, gradeTaught: grade, subject, idCardPhoto },
  });
  setToken(response.token);
  const user = saveUser(response.user);
  await Cart.load().catch(() => {});
  return user;
}

export async function logout() {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } catch (error) {
    /* الخروج محلي برضه */
  }
  clearToken();
  storage.remove(USER_KEY);
  Cart.reset();
}

/** بروفايل المدرس بتاع الحساب الحالي، أو null لو الحساب مش مدرس. */
export async function myTeacher() {
  const response = await request("/api/auth/me");
  const row = response && response.teacher;
  if (!row) return null;
  const known = TEACHERS.find((t) => t.id === row.slug);
  if (known) return known;
  const created = teacherFromApi({ id: row.slug, name: row.name, subject: row.subject, grades: [] });
  TEACHERS.push(created);
  return created;
}

function upsertLocal(list, item) {
  const index = list.findIndex((x) => x.id === item.id);
  if (index === -1) list.push(item);
  else list[index] = item;
}

export async function createCourseRemote(teacher, data) {
  const body = {
    title: data.title,
    subtitle: data.description || "",
    grade: data.grade,
    subject: data.subject,
    price: Number(data.price),
    image: data.image || DEFAULT_COURSE_IMAGE,
    chapters: data.chapters || [],
    published: true,
  };
  const response = await request("/api/courses", { method: "POST", body });
  const course = courseFromApi(response.data, teacher);
  if (teacher.grades.indexOf(course.grade) === -1) teacher.grades.push(course.grade);
  upsertLocal(COURSES, course);
  return course;
}

export async function updateCourseRemote(teacher, id, patch) {
  const body = {};
  if (patch.title !== undefined) body.title = patch.title;
  if (patch.description !== undefined) body.subtitle = patch.description;
  if (patch.price !== undefined) body.price = Number(patch.price);
  if (patch.subject !== undefined) body.subject = patch.subject;
  if (patch.grade !== undefined) body.grade = patch.grade;
  if (patch.chapters !== undefined) body.chapters = patch.chapters;
  const response = await request("/api/courses/" + encodeURIComponent(id), { method: "PATCH", body });
  const course = courseFromApi(response.data, teacher);
  if (teacher.grades.indexOf(course.grade) === -1) teacher.grades.push(course.grade);
  upsertLocal(COURSES, course);
  return course;
}

export async function deleteCourseRemote(id) {
  await request("/api/courses/" + encodeURIComponent(id), { method: "DELETE" });
  const index = COURSES.findIndex((c) => c.id === id);
  if (index !== -1) COURSES.splice(index, 1);
}

/**
 * صور البروفايل. الباك-إند مش فيه رفع ملفات (بياخد روابط صور بس)، فالصور
 * بتفضل معروضة في المتصفح لحد ما نضيف رفع ملفات على السيرفر.
 */
export async function saveProfileImages(teacher, photoFile, coverFile) {
  const updated = Object.assign({}, teacher);
  if (photoFile) updated.image = await blobToDataUrl(await resizeToBlob(photoFile, 500));
  if (coverFile) updated.cover = await blobToDataUrl(await resizeToBlob(coverFile, 900));
  if (!photoFile && !coverFile) return updated;
  const index = TEACHERS.findIndex((t) => t.id === teacher.id);
  if (index !== -1) TEACHERS[index] = updated;
  return updated;
}

/** إنشاء طلب حقيقي في الداتابيز — السعر والإجمالي بيتحسبوا على السيرفر. */
export async function placeOrder(payload) {
  const response = await request("/api/orders", { method: "POST", body: payload });
  return response && response.data;
}
