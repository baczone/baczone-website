import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { validGrade, validSubject } from "./utils.js";

/** URL-driven filter/sort/search/pagination state (same params as the original site). */
export function useListing({ sorts, defaultSort, scrollTarget }) {
  const [params, setParams] = useSearchParams();
  const pageParam = parseInt(params.get("page"), 10);
  const sortParam = params.get("sort");
  const state = {
    grade: validGrade(params.get("grade")),
    category: validSubject(params.get("category")),
    q: params.get("q") || "",
    sort: sorts[sortParam] ? sortParam : defaultSort,
    page: pageParam > 0 ? pageParam : 1,
  };
  const [qInput, setQInput] = useState(state.q);
  const timer = useRef(null);

  function update(changes) {
    const next = { ...state, ...changes };
    if (!("page" in changes)) next.page = 1;
    const p = new URLSearchParams();
    if (next.grade) p.set("grade", next.grade);
    if (next.category) p.set("category", next.category);
    if (next.q.trim()) p.set("q", next.q.trim());
    if (next.sort !== defaultSort) p.set("sort", next.sort);
    if (next.page > 1) p.set("page", next.page);
    setParams(p, { replace: true });
  }
  function reset() {
    setQInput("");
    update({ grade: null, category: null, q: "", sort: defaultSort });
  }
  function onQ(value) {
    setQInput(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value }), 150);
  }
  function setPage(n) {
    update({ page: n });
    const t = scrollTarget && document.querySelector(scrollTarget);
    if (t) t.scrollIntoView({ block: "start" });
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  return { state, update, reset, qInput, onQ, setPage };
}
