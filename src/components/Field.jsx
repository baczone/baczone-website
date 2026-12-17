import { Icon } from "./ui.jsx";

export function FieldError({ id, errors }) {
  const msg = errors[id] || "";
  return <p className="field__error" id={id + "-error"} hidden={!msg}>{msg}</p>;
}
