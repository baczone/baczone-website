import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const valueOf = (el) => (el.type === "checkbox" ? el.checked : el.value);

/**
 * Same validation behaviour as the original site: errors show on submit, then re-validate on blur
 * (deferred while the pointer is down so clicking buttons doesn't shift the layout), and clear as
 * soon as a field becomes valid. Hidden fields are skipped.
 */
export function useFormValidator({ formId, rules, onValid, summaryText }) {
  const [errors, setErrors] = useState({});
  const [summary, setSummary] = useState(null); // { count } | null
  const state = useRef({ tried: false, pointerDown: false, pending: [] });
  const rulesRef = useRef(rules);
  rulesRef.current = rules;
  const onValidRef = useRef(onValid);
  onValidRef.current = onValid;

  function validateField(id) {
    const el = document.getElementById(id);
    if (!el) return "";
    let message = "";
    if (!el.closest("[hidden]")) message = rulesRef.current[id](valueOf(el), el);
    setErrors((prev) => (prev[id] === message ? prev : { ...prev, [id]: message }));
    return message;
  }

  useEffect(() => {
    const s = state.current;
    const belongs = (t) => t && t.id && rulesRef.current[t.id] && document.getElementById(formId) && (t.form === document.getElementById(formId) || document.getElementById(formId).contains(t));
    const down = () => { s.pointerDown = true; };
    const up = () => setTimeout(() => {
      s.pointerDown = false;
      while (s.pending.length) validateField(s.pending.shift());
    }, 0);
    const focusout = (e) => {
      if (!s.tried || !belongs(e.target)) return;
      if (s.pointerDown) s.pending.push(e.target.id);
      else validateField(e.target.id);
    };
    const clearIfValid = (e) => {
      const el = e.target;
      if (s.tried && belongs(el) && el.getAttribute("aria-invalid") === "true" && !rulesRef.current[el.id](valueOf(el), el)) {
        setErrors((prev) => ({ ...prev, [el.id]: "" }));
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    document.addEventListener("focusout", focusout);
    document.addEventListener("input", clearIfValid);
    document.addEventListener("change", clearIfValid);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("focusout", focusout);
      document.removeEventListener("input", clearIfValid);
      document.removeEventListener("change", clearIfValid);
    };
    // eslint-disable-next-line
  }, [formId]);

  // keep aria-invalid in sync with errors
  useEffect(() => {
    Object.keys(rulesRef.current).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("aria-invalid", errors[id] ? "true" : "false");
    });
  });

  function onSubmit(e) {
    e.preventDefault();
    state.current.tried = true;
    let problems = [];
    // flush so errors and the summary are in the DOM before focusing (same scroll result as the original)
    flushSync(() => {
      problems = Object.keys(rulesRef.current).filter((id) => document.getElementById(id) && validateField(id));
      if (summaryText !== undefined) setSummary(problems.length ? { count: problems.length } : null);
    });
    if (problems.length) {
      document.getElementById(problems[0]).focus();
      return;
    }
    onValidRef.current();
  }

  return { errors, summary, onSubmit, validateField };
}
