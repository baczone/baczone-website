// =====================================================================
// myCourses.js — كورسات المدرس. كل حاجة بقت على السيرفر عن طريق الـ API.
// =====================================================================
import { COURSES } from "../data.js";
import * as remote from "./backend.js";

export const api = {
  myTeacher: () => remote.myTeacher(),
  saveProfile: remote.saveProfileImages,
  createCourse: remote.createCourseRemote,
  updateCourse: remote.updateCourseRemote,
  deleteCourse: remote.deleteCourseRemote,
};

export const coursesOf = (teacherId) => COURSES.filter((c) => c.teacherId === teacherId);
