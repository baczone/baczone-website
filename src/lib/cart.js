// =====================================================================
// cart.js — السلة بقت على السيرفر (لكل مستخدم)، والأسعار والإجمالي
// بيتحسبوا هناك. الملف ده بيدير الحالة في الصفحة وبيتكلم مع /api/cart.
// =====================================================================
import { useSyncExternalStore } from "react";
import { GRADES } from "../data.js";
import { storage, getCourse, getTeacher, getBook, buildUrl } from "./utils.js";
import { request } from "./api.js";
import { assetUrl } from "./assets.js";

const USER_KEY = "baczone-user";
const MAX_BOOK_QTY = 10;

let version = 0;
const listeners = new Set();
function emit() {
  version++;
  listeners.forEach((l) => l());
}
export function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}
/** Re-renders the calling component whenever the cart changes. */
export function useCart() {
  return useSyncExternalStore(subscribe, () => version);
}

// آخر رد جاي من السيرفر: {items, count, subtotal, discount, delivery, total, couponCode...}
let summary = null;
let ready = false;

const emptySummary = () => ({
  items: [],
  count: 0,
  subtotal: 0,
  discount: 0,
  delivery: 0,
  total: 0,
  couponCode: null,
  couponAccepted: false,
});

export function hydrate(next) {
  summary = next || emptySummary();
  ready = true;
  emit();
}

export function reset() {
  summary = null;
  ready = true;
  emit();
}

export const isReady = () => ready;

/** بيقرا سلة المستخدم من السيرفر. */
export async function load() {
  const response = await request("/api/cart");
  hydrate(response && response.data);
  return summary;
}

export const makeKey = (type, id) => type + ":" + id;

function clampQty(type, qty) {
  if (type === "course") return 1;
  const n = parseInt(qty, 10);
  if (isNaN(n) || n < 1) return 1;
  return Math.min(n, MAX_BOOK_QTY);
}

function resolve(entry) {
  if (!entry || !entry.slug) return null;
  if (entry.type === "course") {
    const course = getCourse(entry.slug);
    const teacher = course ? getTeacher(course.teacherId) : null;
    const grade = course && GRADES[course.grade] ? GRADES[course.grade].shortLabel : "";
    return {
      key: makeKey("course", entry.slug),
      type: "course",
      id: entry.slug,
      title: entry.title || (course ? course.title : entry.slug),
      subtitle: [teacher ? teacher.name : "", grade].filter(Boolean).join(" • "),
      image: assetUrl(entry.image) || (course ? course.image : ""),
      price: Number(entry.price) || 0,
      oldPrice: course ? course.oldPrice : 0,
      qty: 1,
      url: buildUrl("/course", { id: entry.slug }),
      physical: false,
    };
  }
  const book = getBook(entry.slug);
  const author = book ? getTeacher(book.teacherId) : null;
  return {
    key: makeKey("book", entry.slug),
    type: "book",
    id: entry.slug,
    title: entry.title || (book ? book.title : entry.slug),
    subtitle: (author ? author.name + " • " : "") + "Printed Book",
    image: assetUrl(entry.image) || (book ? book.image : ""),
    price: Number(entry.price) || 0,
    oldPrice: book ? book.oldPrice : 0,
    qty: clampQty("book", entry.qty),
    url: buildUrl("/book", { id: entry.slug }),
    physical: true,
  };
}

export const items = () => (summary ? summary.items : []).map(resolve).filter(Boolean);
export const count = () => (summary ? summary.count : 0);
export const subtotal = () => (summary ? summary.subtotal : 0);
export const discount = () => (summary ? summary.discount : 0);
export const delivery = () => (summary ? summary.delivery : 0);
export const total = () => (summary ? summary.total : 0);
export const couponCode = () => (summary ? summary.couponCode : null);
export const hasPhysical = () => items().some((i) => i.physical);
export const has = (type, id) => (summary ? summary.items : []).some((e) => e.type === type && e.slug === id);

export const LOGIN_EVENT = "baczone-login-required";
export const isLoggedIn = () => {
  const u = storage.get(USER_KEY, null);
  return !!(u && u.name);
};

function failed(error) {
  toast({
    eyebrow: "Cart",
    icon: "error",
    title: "Cart not updated",
    message: (error && error.message) || "Try again.",
  });
}

function apply(result) {
  hydrate(result && result.data);
}

export function add(item, options) {
  const opts = options || {};
  if (!isLoggedIn()) {
    window.dispatchEvent(new CustomEvent(LOGIN_EVENT, { detail: { reason: "cart" } }));
    return null;
  }
  const qtyToAdd = clampQty(item.type, item.qty || 1);
  const existing = summary ? summary.items.find((e) => e.type === item.type && e.slug === item.id) : null;
  const previousQty = existing ? existing.qty : 0;

  request("/api/cart/items", { method: "POST", body: { type: item.type, slug: item.id, qty: qtyToAdd } })
    .then(apply)
    .catch(failed);

  const resolved = resolve({ type: item.type, slug: item.id, qty: 1 });
  if (!opts.silent && resolved) {
    const alreadyOwned = item.type === "course" && previousQty > 0;
    toast({
      title: resolved.title,
      message: alreadyOwned ? "is already in your cart" : "added to your cart",
      undo: alreadyOwned
        ? null
        : () => {
            if (previousQty > 0) setQty(makeKey(item.type, item.id), previousQty);
            else remove(makeKey(item.type, item.id), { silent: true });
          },
    });
  }
  return resolved;
}

export function remove(key, options) {
  const opts = options || {};
  const target = items().find((i) => i.key === key);
  if (!target) return;
  request("/api/cart/items/" + target.type + "/" + encodeURIComponent(target.id), { method: "DELETE" })
    .then(apply)
    .catch(failed);
  if (!opts.silent) {
    toast({
      title: target.title,
      message: "removed from your cart",
      icon: "remove_shopping_cart",
      undo: () => add({ type: target.type, id: target.id, qty: target.qty }, { silent: true }),
    });
  }
}

export function setQty(key, qty) {
  const target = items().find((i) => i.key === key);
  if (!target) return;
  const next = clampQty(target.type, qty);
  if (next === target.qty) return;
  request("/api/cart/items/" + target.type + "/" + encodeURIComponent(target.id), { method: "PATCH", body: { qty: next } })
    .then(apply)
    .catch(failed);
}

export function clear() {
  request("/api/cart", { method: "DELETE" })
    .then(apply)
    .catch(failed);
}

export async function applyCoupon(code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return false;
  try {
    const response = await request("/api/cart/coupon", { method: "POST", body: { code: normalized } });
    apply(response);
    return true;
  } catch (error) {
    return false;
  }
}

export async function removeCoupon() {
  try {
    const response = await request("/api/cart/coupon", { method: "DELETE" });
    apply(response);
  } catch (error) {
    failed(error);
  }
}

// ---- toast store ----
let toastState = null;
let toastId = 0;
const toastListeners = new Set();
export function toast(options) {
  toastState = { ...options, id: ++toastId };
  toastListeners.forEach((l) => l());
}
export function dismissToast(id) {
  if (toastState && toastState.id === id) {
    toastState = null;
    toastListeners.forEach((l) => l());
  }
}
export function useToast() {
  return useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toastState
  );
}
