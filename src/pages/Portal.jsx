import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useSearchParams } from "react-router-dom";
import { GRADES, SUBJECTS } from "../data.js";
import { storage, formatNumber, coverCandidates, avatarCandidates } from "../lib/utils.js";
import { SafeImage } from "../components/ui.jsx";
import { assetUrl } from "../lib/assets.js";
import { api, coursesOf } from "../lib/myCourses.js";
import { hasBackend, logout as signOutBackend, resizeToBlob, blobToDataUrl } from "../lib/backend.js";

const PATHS = {"dashboard": "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z", "menu_book": "M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z", "person": "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z", "settings": "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z", "logout": "M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z", "open_in_new": "M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z", "folder": "M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z", "cloud_upload": "M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z", "payments": "M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zm-9-1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-6v11c0 1.1-.9 2-2 2H4v-2h17V7h2z", "add": "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z", "delete": "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z", "arrow_back": "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z", "close": "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z", "school": "M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z", "play_circle": "M10 16.5l6-4.5-6-4.5v9zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"};
function Icon({ name }) {
  return <svg className="tp-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

const pad = (n) => String(n).padStart(2, "0");
const subjectChip = (k) => (SUBJECTS[k] ? SUBJECTS[k].shortLabel : k);
const lessonCount = (c) => (c.rawChapters || []).reduce((n, ch) => n + (ch.lessons || []).length, 0);

function PortalModal({ title, intro, onClose, children }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, []); // eslint-disable-line
  return (
    <div className="tp-modal" role="presentation">
      <div className="tp-modal__backdrop" onClick={onClose}></div>
      <div className="tp-modal__dialog" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="tp-modal__close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <h2 className="tp-modal__title">{title}</h2>
        {intro ? <p className="tp-modal__intro">{intro}</p> : null}
        {children}
      </div>
    </div>
  );
}

function CourseForm({ course, teacher, onClose, onSaved }) {
  const editing = !!course;
  const [file, setFile] = useState(null);
  const [name, setName] = useState(course ? course.title : "");
  const [subject, setSubject] = useState(course ? course.subject : (SUBJECTS[teacher.subject] ? teacher.subject : ""));
  const [grade, setGrade] = useState(course ? course.grade : "");
  const [desc, setDesc] = useState(course ? (course.subtitle !== course.title ? course.subtitle : "") : "");
  const [price, setPrice] = useState(course ? String(course.price) : "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const p = Number(price);
    if (name.trim().length < 3) return setErr("Enter the course name.");
    if (!subject) return setErr("Choose the subject.");
    if (!grade) return setErr("Choose the grade level.");
    if (!(p > 0)) return setErr("Enter the course price in EGP.");
    if (file && file.size > 5 * 1024 * 1024) return setErr("The image must be 5 MB or smaller.");
    setBusy(true); setErr("");
    try {
      const data = { title: name.trim(), description: desc.trim(), price: p, subject, grade, imageFile: file };
      const saved = editing
        ? await api.updateCourse(teacher, course.id, data)
        : await api.createCourse(teacher, { ...data, chapters: Array.from({ length: 6 }, () => ({ title: "", lessons: [] })) });
      onSaved(saved);
    } catch (e2) { setErr("Couldn't save: " + (e2.message || "try again")); setBusy(false); }
  }

  return (
    <PortalModal title={editing ? "Edit Course" : "Add New Course"} intro={editing ? "Update your course details." : "Enter your course details to publish it to BacZone students."} onClose={onClose}>
      <form className="tp-form" onSubmit={submit} noValidate>
        <div className="tp-field">
          <span className="tp-label">Course Cover Image Upload</span>
          <label className="tp-drop" htmlFor="tp-cover-file">
            {file ? <img src={URL.createObjectURL(file)} alt="Cover preview" /> : editing ? <SafeImage sources={coverCandidates(course)} alt="Current cover" /> : null}
            <span className="tp-drop__icon"><Icon name="cloud_upload" /></span>
            <strong>Upload course cover image</strong>
            <small>PNG or JPG up to 5 MB (16:9 ratio recommended)</small>
          </label>
          <input id="tp-cover-file" className="visually-hidden" type="file" accept="image/png,image/jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-name">Course Name</label>
          <input className="tp-input" id="tp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Physics — Mechanics & Waves" />
        </div>
        <div className="tp-row">
          <div className="tp-field">
            <label className="tp-label" htmlFor="tp-subject">Subject</label>
            <select className="tp-input" id="tp-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">Select subject</option>
              {Object.keys(SUBJECTS).map((k) => <option key={k} value={k}>{SUBJECTS[k].shortLabel}</option>)}
            </select>
          </div>
          <div className="tp-field">
            <label className="tp-label" htmlFor="tp-grade">Grade Level</label>
            <select className="tp-input" id="tp-grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">Select grade</option>
              {Object.keys(GRADES).map((k) => <option key={k} value={k}>{GRADES[k].label}</option>)}
            </select>
          </div>
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-desc">Course Description</label>
          <textarea className="tp-input" id="tp-desc" rows="3" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What students will learn in this course" />
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-price">Course Price (EGP)</label>
          <div className="tp-price"><Icon name="payments" /><input className="tp-input" id="tp-price" type="number" min="1" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="450" /><span>EGP</span></div>
          <small className="tp-hint">BacZone takes a share of the money from every course sale.</small>
        </div>
        {err ? <p className="tp-error" role="alert">{err}</p> : null}
        <div className="tp-actions">
          <button type="button" className="tp-btn tp-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="tp-btn tp-btn--primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save Changes" : "Create Course"}</button>
        </div>
      </form>
    </PortalModal>
  );
}

function MyCourses({ teacher }) {
  const [, bump] = useState(0);
  const [form, setForm] = useState(null); // null | "new" | course
  const list = coursesOf(teacher.id);
  async function remove(c) {
    if (!window.confirm("Delete “" + c.title + "”?")) return;
    await api.deleteCourse(c.id); bump((n) => n + 1);
  }
  return (
    <>
      <h1 className="tp-title">Welcome Back, Teacher!</h1>
      <p className="tp-sub">Manage your courses and educational content.</p>
      <div className="tp-section-head">
        <h2>My Courses</h2>
        {list.length ? <span>{list.length} Active {list.length === 1 ? "Course" : "Courses"}</span> : null}
      </div>
      <div className="tp-grid">
        {list.map((c) => (
          <article className="tp-card" key={c.id}>
            <SafeImage className="tp-card__img" sources={coverCandidates(c)} alt={c.title} />
            <div className="tp-card__body">
              <div className="tp-card__meta"><span className="tp-chip">{subjectChip(c.subject)}</span><span className="tp-price-tag">{formatNumber(c.price)} EGP</span></div>
              <h3>{c.title}</h3>
              <p>{GRADES[c.grade].label}</p>
              <div className="tp-card__actions">
                <Link className="tp-btn tp-btn--primary tp-btn--sm" to={"/portal/course?id=" + c.id}>Manage Course</Link>
                <button type="button" className="tp-btn tp-btn--ghost tp-btn--sm" onClick={() => setForm(c)}>Edit</button>
                <button type="button" className="tp-icon-btn" onClick={() => remove(c)} aria-label={"Delete " + c.title}><Icon name="delete" /></button>
              </div>
            </div>
          </article>
        ))}
        <button type="button" className="tp-add" onClick={() => setForm("new")}>
          <span className="tp-add__plus"><Icon name="add" /></span>Add New Course
        </button>
      </div>
      {form ? <CourseForm course={form === "new" ? null : form} teacher={teacher} onClose={() => setForm(null)} onSaved={() => { setForm(null); bump((n) => n + 1); }} /> : null}
    </>
  );
}

function ContentModal({ index, chapter, onClose, onSave }) {
  const [topic, setTopic] = useState(chapter.title || "");
  const [desc, setDesc] = useState(chapter.description || "");
  const [poster, setPoster] = useState(chapter.poster || "");
  const [video, setVideo] = useState(chapter.videoUrl || "");
  const [lessons, setLessons] = useState(() =>
    (chapter.lessons || []).map((l) => ({ title: l.title || "", videoUrl: l.videoUrl || "", duration: l.duration || 0, free: !!l.free }))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pickPoster(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { setErr("The image must be 8 MB or smaller."); return; }
    setErr("");
    try { setPoster(await blobToDataUrl(await resizeToBlob(file, 560, 0.7))); }
    catch (e) { setErr("Couldn't read that image. Try another one."); }
  }
  const updateLesson = (i, patch) => setLessons((list) => list.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLesson = () => setLessons((list) => list.concat({ title: "", videoUrl: "", duration: 30, free: false }));
  const removeLesson = (i) => setLessons((list) => list.filter((_, idx) => idx !== i));

  async function submit(e) {
    e.preventDefault();
    if (!topic.trim()) { setErr("Give the month a title."); return; }
    setErr("");
    setBusy(true);
    const clean = lessons
      .filter((l) => l.title.trim())
      .map((l) => ({ title: l.title.trim(), videoUrl: l.videoUrl.trim(), duration: Number(l.duration) || 0, free: !!l.free }));
    try {
      await onSave({ title: topic.trim(), description: desc.trim(), poster, videoUrl: video.trim(), lessons: clean });
    } catch (e2) {
      setErr("Couldn't save: " + (e2.message || "try again"));
      setBusy(false);
    }
  }

  return (
    <PortalModal title={"Month " + pad(index + 1)} intro="Title, description, poster and intro video for this month, and the lessons inside it." onClose={onClose}>
      <form className="tp-form" onSubmit={submit} noValidate>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-topic">Month title</label>
          <input className="tp-input" id="tp-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Kinematics & Linear Motion" />
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-mdesc">Month description</label>
          <textarea className="tp-input" id="tp-mdesc" rows="2" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What this month covers" />
        </div>
        <div className="tp-field">
          <span className="tp-label">Month poster image</span>
          <label className="tp-drop" htmlFor="tp-poster">
            {poster ? <SafeImage sources={[assetUrl(poster)]} alt="Poster preview" fallbackIcon="image" /> : null}
            <span className="tp-drop__icon"><Icon name="cloud_upload" /></span>
            <strong>{poster ? "Change the poster" : "Upload a poster image"}</strong>
            <small>PNG or JPG up to 8 MB (16:9 recommended)</small>
          </label>
          <input id="tp-poster" className="visually-hidden" type="file" accept="image/png,image/jpeg" onChange={(e) => pickPoster(e.target.files[0])} />
          {poster ? <button type="button" className="tp-btn tp-btn--ghost tp-btn--sm" onClick={() => setPoster("")}>Remove poster</button> : null}
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-mvideo">Month intro video link</label>
          <input className="tp-input" id="tp-mvideo" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://youtu.be/..." />
        </div>
        <div className="tp-field">
          <span className="tp-label">Lessons</span>
          {lessons.map((l, i) => (
            <div className="tp-lesson-edit" key={i}>
              <input className="tp-input" value={l.title} placeholder="Lesson title" aria-label={"Lesson " + (i + 1) + " title"} onChange={(e) => updateLesson(i, { title: e.target.value })} />
              <input className="tp-input" value={l.videoUrl} placeholder="Video link" aria-label={"Lesson " + (i + 1) + " video link"} onChange={(e) => updateLesson(i, { videoUrl: e.target.value })} />
              <input className="tp-input" type="number" min="0" max="600" value={l.duration} aria-label={"Lesson " + (i + 1) + " duration in minutes"} onChange={(e) => updateLesson(i, { duration: e.target.value })} />
              <label className="tp-free"><input type="checkbox" checked={l.free} onChange={(e) => updateLesson(i, { free: e.target.checked })} />Free</label>
              <button type="button" className="tp-icon-btn" onClick={() => removeLesson(i)} aria-label={"Remove lesson " + (i + 1)}><Icon name="delete" /></button>
            </div>
          ))}
          <button type="button" className="tp-btn tp-btn--ghost tp-btn--sm" onClick={addLesson}>+ Add lesson</button>
          <small className="tp-hint">Duration in minutes. Tick “Free” for a lesson anyone can watch.</small>
        </div>
        {err ? <p className="tp-error" role="alert">{err}</p> : null}
        <div className="tp-actions">
          <button type="button" className="tp-btn tp-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="tp-btn tp-btn--primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </PortalModal>
  );
}

function ManageCourse({ teacher }) {
  const [params] = useSearchParams();
  const [, bump] = useState(0);
  const [edit, setEdit] = useState(null); // month index
  const course = coursesOf(teacher.id).find((c) => c.id === params.get("id"));
  if (!course) return <><p className="tp-sub">Course not found.</p><Link className="tp-back" to="/portal"><Icon name="arrow_back" />Back to My Courses</Link></>;
  const months = course.rawChapters || [];
  async function save(chs) { await api.updateCourse(teacher, course.id, { chapters: chs }); bump((n) => n + 1); }
  return (
    <>
      <Link className="tp-back" to="/portal"><Icon name="arrow_back" />Back to My Courses</Link>
      <section className="tp-hero">
        <SafeImage sources={coverCandidates(course)} alt={course.title} />
        <div>
          <div className="tp-card__meta"><span><span className="tp-chip">{subjectChip(course.subject)}</span> <span className="tp-chip">{GRADES[course.grade].label}</span></span><span className="tp-price-tag">{formatNumber(course.price)} EGP</span></div>
          <h1>{course.title}</h1>
          <p>{course.subtitle !== course.title ? course.subtitle : ""}</p>
        </div>
      </section>
      <div className="tp-section-head"><h2>Course Content</h2><span>{months.length} Monthly Modules · {lessonCount(course)} {lessonCount(course) === 1 ? "Lesson" : "Lessons"}</span></div>
      <div className="tp-grid">
        {months.map((m, i) => (
          <article className="tp-month" key={i}>
            {m.poster ? <SafeImage className="tp-month__poster" sources={[assetUrl(m.poster)].concat(coverCandidates(course))} alt={"Month " + pad(i + 1) + " poster"} loading="lazy" /> : null}
            <div className="tp-month__top"><span className="tp-month__icon"><Icon name="folder" /></span><small>{(m.lessons || []).length} {(m.lessons || []).length === 1 ? "Lesson" : "Lessons"}</small></div>
            <h3>Month {pad(i + 1)}</h3>
            <p>{m.title || "No topic yet"}</p>
            {m.description ? <p className="tp-month__desc">{m.description}</p> : null}
            {m.videoUrl ? <a className="tp-month__link" href={m.videoUrl} target="_blank" rel="noopener">Intro video</a> : null}
            <button type="button" className="tp-btn tp-btn--outline tp-btn--block" onClick={() => setEdit(i)}>+ Add Content</button>
          </article>
        ))}
        <button type="button" className="tp-add tp-add--month" onClick={() => save(months.concat({ title: "", lessons: [] }))}>
          <span className="tp-add__plus"><Icon name="add" /></span>Add Month
        </button>
      </div>
      {edit !== null ? <ContentModal index={edit} chapter={months[edit]} onClose={() => setEdit(null)} onSave={async (ch) => { await save(months.map((m, i) => (i === edit ? ch : m))); setEdit(null); }} /> : null}
    </>
  );
}

function Dashboard({ teacher }) {
  const list = coursesOf(teacher.id);
  const months = list.reduce((n, c) => n + (c.rawChapters || []).length, 0);
  const lessons = list.reduce((n, c) => n + lessonCount(c), 0);
  const stats = [["Courses", list.length, "school"], ["Monthly modules", months, "folder"], ["Lessons", lessons, "play_circle"]];
  return (
    <>
      <h1 className="tp-title">Dashboard</h1>
      <p className="tp-sub">A quick look at your content on BacZone.</p>
      <div className="tp-stats">
        {stats.map(([label, n, icon]) => <div className="tp-stat" key={label}><span className="tp-month__icon"><Icon name={icon} /></span><strong>{n}</strong><small>{label}</small></div>)}
      </div>
      <p className="tp-note"><Icon name="payments" />BacZone takes a share of the money from every course you sell.</p>
      <p><Link className="tp-btn tp-btn--primary" to="/portal">Go to My Courses</Link></p>
    </>
  );
}

function Profile({ teacher, setTeacher }) {
  const [photo, setPhoto] = useState(null);
  const [cover, setCover] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setMsg("");
    try { const t = await api.saveProfile(teacher, photo, cover); setTeacher({ ...t }); setPhoto(null); setCover(null); setMsg("Saved in this browser only — the server has no image upload yet."); }
    catch (e) { setMsg("Couldn't save the images: " + (e.message || "try again")); }
    setBusy(false);
  }
  return (
    <>
      <h1 className="tp-title">My Profile</h1>
      <p className="tp-sub">{teacher.name} · {subjectChip(teacher.subject)} · {(teacher.grades || []).map((g) => GRADES[g] && GRADES[g].shortLabel).filter(Boolean).join(", ")}</p>
      <div className="tp-profile">
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-photo">Your photo</label>
          <input className="tp-input" id="tp-photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} />
          {(photo || teacher.image) ? <SafeImage className="tp-avatar-lg" sources={[photo ? URL.createObjectURL(photo) : "", ...avatarCandidates(teacher)]} alt="Your photo" fallbackIcon="person" /> : null}
        </div>
        <div className="tp-field">
          <label className="tp-label" htmlFor="tp-cover">Cover image for your courses</label>
          <input className="tp-input" id="tp-cover" type="file" accept="image/*" onChange={(e) => setCover(e.target.files[0] || null)} />
          {cover || teacher.cover ? <SafeImage className="tp-cover-lg" sources={[cover ? URL.createObjectURL(cover) : "", assetUrl(teacher.cover), ...coverCandidates({ image: "", subject: teacher.subject })]} alt="Cover" /> : null}
        </div>
      </div>
      <button type="button" className="tp-btn tp-btn--primary" disabled={busy || (!photo && !cover)} onClick={save}>Save photos</button>
      {msg ? <span className="tp-hint" role="status"> {msg}</span> : null}
    </>
  );
}

function Settings({ user }) {
  return (
    <>
      <h1 className="tp-title">Settings</h1>
      <p className="tp-sub">Your teacher account.</p>
      <dl className="tp-dl"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email || "—"}</dd><dt>Storage</dt><dd>{hasBackend ? "Saved on the BacZone server" : "Demo mode: saved in this browser only"}</dd></dl>
      <p className="tp-note"><Icon name="payments" />BacZone takes a share of the money from every course you sell.</p>
    </>
  );
}

export default function Portal() {
  const navigate = useNavigate();
  const user = storage.get("baczone-user", null);
  const isTeacher = !!(user && user.name && user.role === "teacher");
  const [teacher, setTeacher] = useState(null);
  const [state, setState] = useState(isTeacher ? "loading" : "out");
  useEffect(() => { document.title = "Teacher Portal | BacZone"; }, []);
  useEffect(() => {
    if (!isTeacher) return;
    api.myTeacher(user).then((t) => { if (t) { setTeacher(t); setState("ok"); } else setState("out"); }).catch(() => setState("out"));
    // eslint-disable-next-line
  }, []);

  if (state === "out") {
    return (
      <div className="tp-shell tp-shell--center">
        <div className="tp-gate">
          <h1 className="tp-title">Teacher Portal</h1>
          <p className="tp-sub">Sign in as a teacher to manage your courses.</p>
          <Link className="tp-btn tp-btn--primary" to="/login">Go to Login</Link>
        </div>
      </div>
    );
  }
  if (state === "loading") return <div className="tp-shell tp-shell--center"><p className="tp-sub">Loading…</p></div>;

  const nav = [["/portal/dashboard", "dashboard", "Dashboard"], ["/portal", "menu_book", "My Courses"], ["/portal/profile", "person", "My Profile"], ["/portal/settings", "settings", "Settings"]];
  const logout = () => { signOutBackend().then(() => navigate("/login?out=1", { replace: true })); };
  return (
    <div className="tp-shell">
      <header className="tp-top">
        <Link className="tp-brand" to="/portal"><span className="tp-brand__mark"><Icon name="menu_book" /></span><strong>BacZone</strong><small>Teacher Portal</small></Link>
        <div className="tp-top__right">
          <Link className="tp-icon-btn" to="/" aria-label="View the website"><Icon name="open_in_new" /></Link>
          <div className="tp-user"><SafeImage sources={avatarCandidates(teacher)} alt={teacher.name} fallbackIcon="person" /><span><strong>{teacher.name}</strong><small>{subjectChip(teacher.subject)} Educator</small></span></div>
        </div>
      </header>
      <div className="tp-body">
        <nav className="tp-side" aria-label="Teacher portal">
          <ul>
            {nav.map(([to, icon, label]) => (
              <li key={to}><NavLink end className={({ isActive }) => "tp-nav" + (isActive ? " is-active" : "")} to={to}><Icon name={icon} />{label}</NavLink></li>
            ))}
          </ul>
          <button type="button" className="tp-nav tp-nav--logout" onClick={logout}><Icon name="logout" />Logout</button>
        </nav>
        <main className="tp-main">
          <Routes>
            <Route index element={<MyCourses teacher={teacher} />} />
            <Route path="dashboard" element={<Dashboard teacher={teacher} />} />
            <Route path="course" element={<ManageCourse teacher={teacher} />} />
            <Route path="profile" element={<Profile teacher={teacher} setTeacher={setTeacher} />} />
            <Route path="settings" element={<Settings user={user} />} />
            <Route path="*" element={<Navigate to="/portal" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
