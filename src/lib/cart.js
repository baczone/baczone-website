import { useSyncExternalStore } from "react";
import { GRADES, SITE } from "../data.js";
import { storage, getCourse, getTeacher, getBook, buildUrl } from "./utils.js";

const STORAGE_KEY = "baczone-cart";
const COUPON_KEY = "baczone-coupon";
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

window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY || e.key === COUPON_KEY) emit();
});

const read = () => {
  const saved = storage.get(STORAGE_KEY, []);
  return Array.isArray(saved) ? saved : [];
};
function write(entries) {
  storage.set(STORAGE_KEY, entries);
  emit();
}
export const makeKey = (type, id) => type + ":" + id;

function clampQty(type, qty) {
  if (type === "course") return 1;
  const n = parseInt(qty, 10);
  if (isNaN(n) || n < 1) return 1;
  return Math.min(n, MAX_BOOK_QTY);
}

function resolve(entry) {
  if (entry.type === "course") {
    const course = getCourse(entry.id);
    if (!course) return null;
    const teacher = getTeacher(course.teacherId);
    return {
      key: makeKey("course", course.id), type: "course", id: course.id, title: course.title,
      subtitle: (teacher ? teacher.name : "") + " • " + GRADES[course.grade].shortLabel,
      image: course.image, price: course.price, oldPrice: course.oldPrice, qty: 1,
      url: buildUrl("/course", { id: course.id }), physical: false,
    };
  }
  if (entry.type === "book") {
    const book = getBook(entry.id);
    if (!book) return null;
    const author = getTeacher(book.teacherId);
    return {
      key: makeKey("book", book.id), type: "book", id: book.id, title: book.title,
      subtitle: (author ? author.name : "") + " • Printed Book",
      image: book.image, price: book.price, oldPrice: book.oldPrice,
      qty: clampQty("book", entry.qty), url: buildUrl("/book", { id: book.id }), physical: true,
    };
  }
  return null;
}

export const items = () => read().map(resolve).filter(Boolean);
export const count = () => items().reduce((s, i) => s + i.qty, 0);
export const subtotal = () => items().reduce((s, i) => s + i.price * i.qty, 0);
export const has = (type, id) => read().some((e) => e.type === type && e.id === id);
export const hasPhysical = () => items().some((i) => i.physical);

export const LOGIN_EVENT = "baczone-login-required";
export const isLoggedIn = () => { const u = storage.get("baczone-user", null); return !!(u && u.name); };

export function add(item, options) {
  const opts = options || {};
  if (!isLoggedIn()) {
    window.dispatchEvent(new CustomEvent(LOGIN_EVENT, { detail: { reason: "cart" } }));
    return null;
  }
  const entries = read();
  const qtyToAdd = clampQty(item.type, item.qty || 1);
  const existing = entries.find((e) => e.type === item.type && e.id === item.id);
  const previousQty = existing ? existing.qty : 0;
  if (existing) existing.qty = clampQty(item.type, existing.qty + qtyToAdd);
  else entries.push({ type: item.type, id: item.id, qty: qtyToAdd });
  write(entries);

  const resolved = resolve({ type: item.type, id: item.id, qty: 1 });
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
  const entries = read();
  const index = entries.findIndex((e) => makeKey(e.type, e.id) === key);
  if (index === -1) return;
  const removed = entries.splice(index, 1)[0];
  write(entries);
  const resolved = resolve(removed);
  if (!opts.silent && resolved) {
    toast({
      title: resolved.title,
      message: "removed from your cart",
      icon: "remove_shopping_cart",
      undo: () => {
        const current = read();
        current.splice(Math.min(index, current.length), 0, removed);
        write(current);
      },
    });
  }
}

export function setQty(key, qty) {
  const entries = read();
  const entry = entries.find((i) => makeKey(i.type, i.id) === key);
  if (!entry) return;
  entry.qty = clampQty(entry.type, qty);
  write(entries);
}

export function clear() {
  storage.remove(COUPON_KEY);
  write([]);
}

export function applyCoupon(code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (normalized === SITE.coupon.code) {
    storage.set(COUPON_KEY, normalized);
    emit();
    return true;
  }
  return false;
}
export function removeCoupon() {
  storage.remove(COUPON_KEY);
  emit();
}
export const discount = () =>
  storage.get(COUPON_KEY, null) === SITE.coupon.code && items().length > 0
    ? Math.min(SITE.coupon.discount, subtotal())
    : 0;
export const delivery = () => (hasPhysical() ? SITE.deliveryFee : 0);
export const total = () => Math.max(0, subtotal() - discount() + delivery());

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
