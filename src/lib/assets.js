// =====================================================================
// assets.js — مسارات الصور
//
// الباك-إند بيرجّع مسارات زي "image/profile-3.jpg" من غير / في الأول.
// على مسار جوّاه الموقع زي /portal/course المتصفح بيفسّرها كـ
// "/portal/image/profile-3.jpg" فالصورة بتتكسر. الدالة دي بتخلي المسار
// دايمًا من الجذر، وبتسيب الروابط الكاملة وصور data: زي ما هي.
// =====================================================================

export function assetUrl(src) {
  const value = String(src || "").trim();
  if (!value) return "";
  if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(value)) return value;
  return "/" + value.replace(/^\.?\/*/, "");
}

// صورة افتراضية لكل مادة (لو الكورس والكتاب مالهمش صورة)
export const SUBJECT_PLACEHOLDER = {
  Arabic: "/image/placeholders/arabic.svg",
  English: "/image/placeholders/english.svg",
  Maths: "/image/placeholders/maths.svg",
  Physics: "/image/placeholders/physics.svg",
  Chemistry: "/image/placeholders/chemistry.svg",
  Biology: "/image/placeholders/biology.svg",
};

export const DEFAULT_COVER = "/image/image-grade-3.jpg";
export const DEFAULT_AVATAR = "/image/profile-3.jpg";

export function subjectPlaceholder(subject) {
  return SUBJECT_PLACEHOLDER[subject] || DEFAULT_COVER;
}
