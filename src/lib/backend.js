import { TEACHERS, COURSES } from "../data.js";
import { supabase } from "./supabase.js";

const DEFAULT_TEACHER_IMAGE = "/image/profile-3.jpg";
const DEFAULT_COURSE_IMAGE = "/image/image-grade-3.jpg";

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

export function teacherFromRow(t) {
  const subjectLabel = t.subject;
  return {
    id: t.id,
    name: t.name,
    subject: t.subject,
    grades: t.grades && t.grades.length ? t.grades : ["first"],
    image: t.photo_url || DEFAULT_TEACHER_IMAGE,
    cover: t.cover_url || "",
    title: "BacZone Teacher",
    specialty: subjectLabel,
    badge: "New Teacher",
    badgeIcon: "workspace_premium",
    rating: 5,
    reviews: 0,
    students: 0,
    experience: 1,
    bio: "BacZone teacher. Courses added from the teacher workspace.",
    about: "BacZone teacher. Courses added from the teacher workspace.",
    highlights: ["Structured month-by-month lessons"],
    tags: [subjectLabel],
    passRate: 100,
    timeline: [],
    custom: true,
  };
}

export function courseFromRow(c, teacher) {
  const raw = c.chapters || [];
  // The public course page needs a title and at least one lesson per month.
  const shown = raw.map((ch, i) => ({
    title: ch.title || "Month " + (i + 1),
    lessons: ch.lessons && ch.lessons.length ? ch.lessons : [{ title: "Lessons coming soon", duration: 30, free: false }],
  }));
  return {
    id: c.id,
    teacherId: c.teacher_id,
    grade: c.grade,
    subject: c.subject,
    title: c.title,
    arabicTitle: "",
    subtitle: c.description || c.title,
    price: Number(c.price),
    oldPrice: Number(c.price),
    hours: Math.max(1, Math.round(raw.reduce((n, ch) => n + (ch.lessons || []).reduce((m, l) => m + (l.duration || 0), 0), 0) / 60)),
    image: c.image_url || (teacher && teacher.cover) || DEFAULT_COURSE_IMAGE,
    rating: 5,
    reviewsCount: 0,
    outcomes: ["Follow a clear month-by-month plan", "Learn from your teacher's own lessons"],
    requirements: ["A phone or computer with internet"],
    chapters: shown,
    rawChapters: raw,
    reviews: [],
    custom: true,
  };
}

function upsertLocal(list, item) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) list.push(item); else list[i] = item;
}

/** Pull every teacher and course from Supabase into the site's data arrays. */
export async function loadRemote() {
  if (!supabase) return;
  try {
    const [t, c] = await Promise.all([
      supabase.from("teachers").select("*"),
      supabase.from("courses").select("*").order("created_at"),
    ]);
    (t.data || []).forEach((row) => upsertLocal(TEACHERS, teacherFromRow(row)));
    (c.data || []).forEach((row) => {
      const teacher = TEACHERS.find((x) => x.id === row.teacher_id);
      if (teacher && !teacher.grades.includes(row.grade)) teacher.grades.push(row.grade);
      upsertLocal(COURSES, courseFromRow(row, teacher));
    });
  } catch (e) { /* site still works with the built-in data */ }
}

async function upload(bucket, path, blob) {
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;
}
const publicUrl = (bucket, path) => supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl + "?v=" + Date.now();

export async function signUpTeacher({ email, password, name, age, phone, grade, subject, idFile }) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, role: "teacher" } } });
  if (error) throw error;
  if (!data.session) throw new Error("Confirm email is still ON in Supabase. Turn it off in Authentication > Sign In / Providers > Email.");
  const uid = data.user.id;
  const idPath = uid + "/id-card.jpg";
  await upload("teacher-ids", idPath, await resizeToBlob(idFile, 1400));
  const a = await supabase.from("teachers").insert({ id: uid, name, subject, grades: [grade] });
  if (a.error) throw a.error;
  const b = await supabase.from("teacher_private").insert({ id: uid, age, phone, id_card_path: idPath });
  if (b.error) throw b.error;
  return { name, email, role: "teacher", subject };
}

export async function signInTeacher(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: row } = await supabase.from("teachers").select("*").eq("id", data.user.id).maybeSingle();
  if (!row) { await supabase.auth.signOut(); throw new Error("This account is not a teacher account. Create a teacher account first."); }
  return { name: row.name, email, role: "teacher", subject: row.subject };
}

export const signOutBackend = () => (supabase ? supabase.auth.signOut() : Promise.resolve());

/** The signed-in teacher's own row, or null. */
export async function myTeacher() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const { data: row } = await supabase.from("teachers").select("*").eq("id", data.session.user.id).maybeSingle();
  if (!row) return null;
  const t = teacherFromRow(row);
  upsertLocal(TEACHERS, t);
  return t;
}

export async function saveProfileImages(teacher, photoFile, coverFile) {
  const patch = {};
  if (photoFile) { const p = teacher.id + "/photo.jpg"; await upload("site-images", p, await resizeToBlob(photoFile, 500)); patch.photo_url = publicUrl("site-images", p); }
  if (coverFile) { const p = teacher.id + "/cover.jpg"; await upload("site-images", p, await resizeToBlob(coverFile, 900)); patch.cover_url = publicUrl("site-images", p); }
  if (!Object.keys(patch).length) return teacher;
  const { data, error } = await supabase.from("teachers").update(patch).eq("id", teacher.id).select().single();
  if (error) throw error;
  const t = teacherFromRow(data);
  upsertLocal(TEACHERS, t);
  return t;
}

export async function createCourseRemote(teacher, { title, description, price, subject, grade, imageFile, chapters }) {
  let image_url = null;
  if (imageFile) {
    const p = teacher.id + "/c-" + Date.now() + ".jpg";
    await upload("site-images", p, await resizeToBlob(imageFile, 800));
    image_url = publicUrl("site-images", p);
  }
  const { data, error } = await supabase.from("courses")
    .insert({ teacher_id: teacher.id, title, description, price, subject, grade, image_url, chapters }).select().single();
  if (error) throw error;
  if (!teacher.grades.includes(grade)) teacher.grades.push(grade);
  const course = courseFromRow(data, teacher);
  upsertLocal(COURSES, course);
  return course;
}

export async function updateCourseRemote(teacher, id, patch) {
  const row = {};
  ["title", "description", "price", "subject", "grade", "chapters"].forEach((k) => { if (patch[k] !== undefined) row[k] = patch[k]; });
  if (patch.imageFile) {
    const p = teacher.id + "/c-" + Date.now() + ".jpg";
    await upload("site-images", p, await resizeToBlob(patch.imageFile, 800));
    row.image_url = publicUrl("site-images", p);
  }
  const { data, error } = await supabase.from("courses").update(row).eq("id", id).select().single();
  if (error) throw error;
  if (!teacher.grades.includes(data.grade)) teacher.grades.push(data.grade);
  const course = courseFromRow(data, teacher);
  upsertLocal(COURSES, course);
  return course;
}

export async function deleteCourseRemote(id) {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) throw error;
  const i = COURSES.findIndex((c) => c.id === id);
  if (i !== -1) COURSES.splice(i, 1);
}
