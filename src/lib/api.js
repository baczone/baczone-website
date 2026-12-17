// =====================================================================
// api.js — الاتصال بالباك-إند (Node + Express + MongoDB)
//
// كل الطلبات بتروح على http://localhost:4000/api — ده نفس السيرفر اللي
// بيشغّل الموقع القديم. تقدر تغيّر العنوان من ملف .env بمفتاح VITE_API_URL.
// =====================================================================

const BASE = String(import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/+$/, "");
const TOKEN_KEY = "baczone-token";

export const API_BASE = BASE;

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || null;
  } catch (error) {
    return null;
  }
}

export function setToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    /* ignore */
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    /* ignore */
  }
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details || null;
  }
}

/** بيبعت طلب للـ API وبيرجع الـ JSON (أو null لو الرد فاضي). */
export async function request(path, options) {
  const opts = options || {};
  const headers = {};
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const token = opts.auth === false ? null : getToken();
  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  let response;
  try {
    response = await fetch(BASE + path, {
      method: opts.method || "GET",
      headers: headers,
      credentials: "include",
      // مفيش كاش: من غيرها المتصفح ممكن يرجّع نسخة قديمة من /api/bootstrap
      // (رد 304) بعد تسجيل الدخول، فتظهر الصفحة كأنك مش داخل.
      cache: "no-store",
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch (error) {
    throw new ApiError("مش قادر أوصل للسيرفر. اتأكد إن الباك-إند شغال على " + BASE, 0);
  }

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (error) {
    json = null;
  }

  if (!response.ok) {
    const problem = (json && json.error) || {};
    throw new ApiError(problem.message || "حصل خطأ (" + response.status + ")", response.status, problem.details || null);
  }

  return json;
}
