import { TEACHERS, COURSES } from "../data.js";
import { storage } from "./utils.js";
import { hasBackend } from "./supabase.js";
import * as remote from "./backend.js";
import { resizeToBlob, blobToDataUrl, teacherFromRow } from "./backend.js";

// Browser-only demo storage, used when no backend keys are set.
const TKEY = "baczone-custom-teachers";
const CKEY = "baczone-custom-courses";
const slug = (user) => "t-" + String(user.email || user.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const saveT = (t) => storage.set(TKEY, storage.get(TKEY, []).filter((x) => x.id !== t.id).concat(t));

async function localTeacher(user) {
  const id = slug(user);
  let t = TEACHERS.find((x) => x.id === id);
  if (!t) {
    t = teacherFromRow({ id, name: user.name, subject: user.subject || "Arabic", grades: [] });
    TEACHERS.push(t);
    saveT(t);
  }
  return t;
}
async function localProfile(teacher, photoFile, coverFile) {
  if (photoFile) teacher.image = await blobToDataUrl(await resizeToBlob(photoFile, 300, 0.7));
  if (coverFile) teacher.cover = await blobToDataUrl(await resizeToBlob(coverFile, 600, 0.7));
  saveT(teacher);
  return teacher;
}
async function localCreate(teacher, d) {
  const image_url = d.imageFile ? await blobToDataUrl(await resizeToBlob(d.imageFile, 600, 0.7)) : null;
  const row = { id: "c-" + Date.now().toString(36), teacher_id: teacher.id, title: d.title, description: d.description, price: d.price, subject: d.subject, grade: d.grade, image_url, chapters: d.chapters };
  if (teacher.grades.indexOf(d.grade) === -1) { teacher.grades.push(d.grade); saveT(teacher); }
  const course = remote.courseFromRow(row, teacher);
  COURSES.push(course);
  storage.set(CKEY, storage.get(CKEY, []).concat(course));
  return course;
}
async function localUpdate(teacher, id, patch) {
  const old = COURSES.find((c) => c.id === id);
  const row = { id, teacher_id: old.teacherId, title: old.title, description: old.subtitle, price: old.price, subject: old.subject, grade: old.grade, image_url: old.image, chapters: old.rawChapters || [] };
  ["title", "description", "price", "subject", "grade", "chapters"].forEach((k) => { if (patch[k] !== undefined) row[k] = patch[k]; });
  if (patch.imageFile) row.image_url = await blobToDataUrl(await resizeToBlob(patch.imageFile, 600, 0.7));
  if (teacher.grades.indexOf(row.grade) === -1) { teacher.grades.push(row.grade); saveT(teacher); }
  const course = remote.courseFromRow(row, teacher);
  COURSES[COURSES.indexOf(old)] = course;
  storage.set(CKEY, storage.get(CKEY, []).map((c) => (c.id === id ? course : c)));
  return course;
}
async function localDelete(id) {
  const i = COURSES.findIndex((c) => c.id === id && c.custom);
  if (i !== -1) COURSES.splice(i, 1);
  storage.set(CKEY, storage.get(CKEY, []).filter((c) => c.id !== id));
}

export const api = hasBackend
  ? { myTeacher: () => remote.myTeacher(), saveProfile: remote.saveProfileImages, createCourse: remote.createCourseRemote, updateCourse: remote.updateCourseRemote, deleteCourse: remote.deleteCourseRemote }
  : { myTeacher: (user) => localTeacher(user), saveProfile: localProfile, createCourse: localCreate, updateCourse: localUpdate, deleteCourse: localDelete };

export const coursesOf = (teacherId) => COURSES.filter((c) => c.teacherId === teacherId && c.custom);
