import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { GRADES, SUBJECTS, SITE } from "../data.js";
import { buildUrl, formatNumber, getTeacher, coursesByTeacher } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";

export const Icon = ({ name, className }) => (
  <span className={"icon" + (className ? " " + className : "")} aria-hidden="true">{name}</span>
);

export const Arabic = ({ text, className }) => (
  <span lang="ar" dir="rtl" className={className}>{text}</span>
);

// صورة بتحاول أكتر من مصدر بالترتيب: لو الأول فشل بيجرّب اللي بعده،
// ولو كلهم فشلوا بيعرض مربع فيه أيقونة بدل علامة الصورة المكسورة.
export function SafeImage({ sources, alt, className, fallbackIcon, ...rest }) {
  const list = (Array.isArray(sources) ? sources : [sources]).filter(Boolean);
  const key = list.join("|");
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setIndex(0); setFailed(false); }, [key]);
  const src = list[index] || "";
  if (!src || failed) {
    return (
      <span className={"img-fallback" + (className ? " " + className : "")} role="img" aria-label={alt || ""}>
        <Icon name={fallbackIcon || "menu_book"} />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt || ""}
      className={className}
      onError={() => { if (index < list.length - 1) setIndex(index + 1); else setFailed(true); }}
      {...rest}
    />
  );
}

export function Price({ price, oldPrice }) {
  return (
    <span className="price">
      <span className="price__current">{formatNumber(price)}</span>
      <span className="price__currency">EGP</span>
      {oldPrice && oldPrice > price ? (
        <del className="price__old"><span className="visually-hidden">Was </span>{formatNumber(oldPrice)} EGP</del>
      ) : null}
    </span>
  );
}

export function Rating({ rating, count, countLabel }) {
  return (
    <span className="rating">
      <span className="icon" aria-hidden="true">star</span>
      <span><span className="visually-hidden">Rated </span>{Number(rating).toFixed(1)}</span>
      {count ? <span className="rating__count">({formatNumber(count)}{countLabel ? " " + countLabel : ""})</span> : null}
    </span>
  );
}

export function Stars({ rating }) {
  const rounded = Math.round(rating);
  return (
    <span className="stars" role="img" aria-label={rating + " out of 5 stars"}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={"icon" + (i <= rounded ? " icon--filled" : "")} aria-hidden="true">star</span>
      ))}
    </span>
  );
}

export function AddToCartButton({ type, id, qty, className, children, title }) {
  return (
    <button type="button" className={className} onClick={() => Cart.add({ type, id, qty: qty || 1 })}>
      {children}
      <span className="visually-hidden">: {title}</span>
    </button>
  );
}

export function CourseCard({ course, highlight }) {
  const teacher = getTeacher(course.teacherId);
  const url = buildUrl("/course", { id: course.id });
  return (
    <article className={"course-card" + (highlight ? " course-card--highlight" : "")}>
      {highlight ? <span className="course-card__flag"><Icon name="bookmark" className="icon--sm" />Your Grade</span> : null}
      <Link className="course-card__media" to={url} tabIndex={-1} aria-hidden="true">
        <img src={course.image} alt="" width="640" height="400" loading="lazy" />
      </Link>
      <div className="course-card__tags">
        <span className="badge badge--light">{SUBJECTS[course.subject].label}</span>
        <span className="badge badge--secondary">{GRADES[course.grade].shortLabel}</span>
      </div>
      <div className="course-card__body">
        <Rating rating={course.rating} count={course.reviewsCount} countLabel="reviews" />
        <h3 className="course-card__title"><Link to={url}>{course.title}</Link></h3>
        <p className="course-card__teacher"><Icon name="person" className="icon--sm" />{teacher ? teacher.name : ""}</p>
        <div className="course-card__footer">
          <div className="course-card__price"><span className="course-card__label">Full Unit</span><Price price={course.price} /></div>
          <Link className="btn btn--secondary btn--sm" to={url}>View Course<span className="visually-hidden">: {course.title}</span></Link>
        </div>
      </div>
    </article>
  );
}

export function FacultyCard({ teacher }) {
  const url = buildUrl("/teacher", { id: teacher.id });
  const n = coursesByTeacher(teacher.id).length;
  return (
    <article className="faculty-card">
      <div className="faculty-card__avatar">
        <img src={teacher.image} alt={"Portrait of " + teacher.name} width="176" height="176" loading="lazy" />
        <span className="faculty-card__verified" title="Verified teacher"><Icon name="check" /><span className="visually-hidden">Verified teacher</span></span>
      </div>
      <h3 className="faculty-card__name">{teacher.name}</h3>
      <p className="faculty-card__title">{teacher.title}</p>
      <dl className="faculty-card__stats">
        <div><dt>Experience</dt><dd>{teacher.experience} Years</dd></div>
        <div><dt>Rating</dt><dd><Icon name="star" className="faculty-card__star" />{teacher.rating.toFixed(1)}</dd></div>
        <div><dt>Courses</dt><dd>{n}</dd></div>
      </dl>
      <Link className="btn btn--outline btn--sm btn--block" to={url}>View Profile &amp; Courses<span className="visually-hidden">: {teacher.name}</span></Link>
    </article>
  );
}

export function BookFeature({ book }) {
  const author = getTeacher(book.teacherId);
  const url = buildUrl("/book", { id: book.id });
  return (
    <article className="book-feature">
      <Link className="book-feature__cover" to={url} tabIndex={-1} aria-hidden="true">
        <img src={book.image} alt="" width="240" height="320" loading="lazy" />
      </Link>
      <div className="book-feature__body">
        <span className="badge badge--secondary">{book.badge}</span>
        <h3 className="book-feature__title"><Link to={url}>{book.title}</Link></h3>
        <p className="book-feature__meta">By {author ? author.name : ""}</p>
        <p className="book-feature__note"><Icon name="menu_book" className="icon--sm" />{book.note}</p>
        <div className="book-feature__footer">
          <Price price={book.price} oldPrice={book.oldPrice} />
          <AddToCartButton type="book" id={book.id} title={book.title} className="btn btn--primary btn--sm">
            <Icon name="add_shopping_cart" />Add to Cart
          </AddToCartButton>
        </div>
      </div>
    </article>
  );
}

export function ReviewCard({ review }) {
  return (
    <figure className="review-card">
      <Stars rating={review.rating || 5} />
      <blockquote className="review-card__quote"><p>&ldquo;{review.text}&rdquo;</p></blockquote>
      <figcaption className="review-card__author">
        <span>
          <span className="review-card__name">{review.name}</span>
          <span className="review-card__city">{review.city}</span>
        </span>
        {review.score ? <span className="badge badge--secondary review-card__score">{review.score}%</span> : null}
      </figcaption>
    </figure>
  );
}

export function Avatar({ teacher, className }) {
  return (
    <span className={"avatar " + (className || "")}>
      <img src={teacher.image} alt="" width="128" height="128" loading="lazy" />
      <span className="avatar__verified" title="Verified teacher"><Icon name="check" /></span>
    </span>
  );
}

export function teacherCourseUrl(teacher, grade) {
  const match = grade && coursesByTeacher(teacher.id).find((c) => c.grade === grade);
  return match ? buildUrl("/course", { id: match.id }) : buildUrl("/teacher", { id: teacher.id, grade }) + "#courses";
}

export function TeacherCard({ teacher, grade }) {
  const profileUrl = buildUrl("/teacher", { id: teacher.id });
  const n = coursesByTeacher(teacher.id).length;
  return (
    <article className="teacher-card">
      <div className="teacher-card__top">
        <span className="badge badge--secondary"><Icon name={teacher.badgeIcon} />{teacher.badge}</span>
        <Rating rating={teacher.rating} count={teacher.reviews} />
      </div>
      <div className="teacher-card__profile">
        <Avatar teacher={teacher} className="avatar--lg" />
        <div className="teacher-card__intro">
          <h3 className="teacher-card__name"><Link to={profileUrl}>{teacher.name}</Link></h3>
          <p className="teacher-card__title"><Icon name="history_edu" className="icon--sm" />{teacher.title} • {teacher.experience} Years Exp.</p>
          <p className="teacher-card__bio">{teacher.bio}</p>
        </div>
      </div>
      <ul className="tag-list" role="list">
        {teacher.tags.map((t) => <li key={t} className="tag">{t}</li>)}
        <li className="tag tag--accent">{n}{n === 1 ? " Active Course" : " Active Courses"}</li>
      </ul>
      <dl className="teacher-card__stats">
        <div><dt>Pass Rate</dt><dd>{teacher.passRate}%</dd></div>
        <div><dt>Students</dt><dd>{formatNumber(teacher.students)}</dd></div>
        <div><dt>Teaches</dt><dd>{teacher.grades.length}{teacher.grades.length === 1 ? " Grade" : " Grades"}</dd></div>
      </dl>
      <div className="teacher-card__actions">
        <Link className="btn btn--secondary" to={profileUrl}>View Profile<span className="visually-hidden">: {teacher.name}</span></Link>
        <Link className="btn btn--primary" to={teacherCourseUrl(teacher, grade)}>Explore Courses<Icon name="arrow_forward" /><span className="visually-hidden"> by {teacher.name}</span></Link>
      </div>
    </article>
  );
}

export function TeacherTile({ teacher }) {
  const url = buildUrl("/teacher", { id: teacher.id });
  const n = coursesByTeacher(teacher.id).length;
  return (
    <article className="teacher-tile">
      <div className="teacher-tile__head">
        <Avatar teacher={teacher} />
        <div>
          <h3 className="teacher-tile__name"><Link to={url}>{teacher.name}</Link></h3>
          <p className="teacher-tile__specialty">{teacher.specialty}</p>
          <Rating rating={teacher.rating} count={teacher.students} countLabel="students" />
        </div>
      </div>
      <ul className="teacher-tile__meta" role="list">
        <li><Icon name="history_edu" className="icon--sm" />{teacher.experience} Years Exp.</li>
        <li><Icon name="menu_book" className="icon--sm" />{n}{n === 1 ? " Course" : " Courses"}</li>
        <li><Icon name={SUBJECTS[teacher.subject].icon} className="icon--sm" />{SUBJECTS[teacher.subject].shortLabel}</li>
      </ul>
      <p className="teacher-tile__bio">{teacher.bio}</p>
      <ul className="tag-list" role="list" aria-label="Grades taught">
        {teacher.grades.map((g) => <li key={g} className="tag">{GRADES[g].shortLabel}</li>)}
      </ul>
      <Link className="btn btn--primary btn--block" to={url}>View Profile<Icon name="arrow_forward" /><span className="visually-hidden">: {teacher.name}</span></Link>
    </article>
  );
}

export function BookCard({ book }) {
  const author = getTeacher(book.teacherId);
  const url = buildUrl("/book", { id: book.id });
  return (
    <article className="book-card">
      <div className="book-card__media">
        <span className="badge badge--light book-card__grade">{GRADES[book.grade].shortLabel}</span>
        <span className="badge badge--primary book-card__badge">{book.badge}</span>
        <Link className="book-card__cover" to={url} tabIndex={-1} aria-hidden="true">
          <img src={book.image} alt="" width="240" height="320" loading="lazy" />
        </Link>
      </div>
      <div className="book-card__body">
        <p className="book-card__meta"><span className="badge badge--surface">{SUBJECTS[book.subject].label}</span>
          <span><Icon name="verified" className="icon--sm" />{book.features[0]}</span></p>
        <h3 className="book-card__title"><Link to={url}>{book.title}</Link></h3>
        <p className="book-card__author">By <strong>{author ? author.name : ""}</strong>{author ? " (" + author.title + ")" : ""}</p>
        <p className="book-card__pages"><Icon name="menu_book" className="icon--sm" />{book.pages} Pages • {book.note}</p>
        <div className="book-card__price"><Price price={book.price} oldPrice={book.oldPrice} />
          <span className="book-card__stock"><Icon name="check_circle" className="icon--sm" />In Stock</span></div>
        <div className="book-card__actions">
          <Link className="btn btn--secondary btn--sm" to={url}>View Details<span className="visually-hidden">: {book.title}</span></Link>
          <AddToCartButton type="book" id={book.id} title={book.title} className="btn btn--primary btn--sm">
            <Icon name="shopping_bag" />Add to Cart
          </AddToCartButton>
        </div>
      </div>
    </article>
  );
}

export function UnitCard({ course }) {
  const url = buildUrl("/course", { id: course.id });
  const lessons = course.chapters.reduce((s, c) => s + c.lessons.length, 0);
  return (
    <article className="unit-card">
      <div className="unit-card__top">
        <span className="badge badge--secondary">{SUBJECTS[course.subject].shortLabel} • {GRADES[course.grade].shortLabel}</span>
        <span className="unit-card__time"><Icon name="timer" className="icon--sm" />{course.hours}h • {lessons} lessons</span>
      </div>
      <h3 className="unit-card__title"><Link to={url}>{course.title}</Link></h3>
      {course.arabicTitle ? <Arabic text={course.arabicTitle} className="unit-card__arabic" /> : null}
      <p className="unit-card__desc">{course.subtitle}</p>
      <div className="unit-card__foot">
        <div><span className="course-card__label">Unit Enrollment</span><Price price={course.price} oldPrice={course.oldPrice} /></div>
        <Link className="icon-btn unit-card__go" to={url} aria-label={"Open " + course.title}><Icon name="arrow_forward" /></Link>
      </div>
    </article>
  );
}

export function ChipGroup({ options, current, onSelect }) {
  return options.map((o) => {
    const active = (current || "") === o.value;
    return (
      <button key={o.value} type="button" className={"chip" + (active ? " is-active" : "")} aria-pressed={active} onClick={() => onSelect(o.value)}>
        {active ? <Icon name="check" className="icon--sm" /> : null}{o.label}
      </button>
    );
  });
}

export const gradeOptions = (allLabel) => [{ value: "", label: allLabel || "All Grades" }].concat(Object.keys(GRADES).map((k) => ({ value: k, label: GRADES[k].shortLabel })));
export const subjectOptions = (allLabel) => [{ value: "", label: allLabel || "All Subjects" }].concat(Object.keys(SUBJECTS).map((k) => ({ value: k, label: SUBJECTS[k].shortLabel })));

export function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= totalPages; i++) {
    const far = Math.abs(i - page) > 1 && i !== 1 && i !== totalPages;
    nums.push(
      <button key={i} type="button" className={"pagination__btn pagination__num" + (far ? " pagination__num--far" : "")} aria-current={i === page ? "page" : undefined} aria-label={"Page " + i} onClick={() => onPage(i)}>{i}</button>
    );
  }
  return (
    <>
      <button type="button" className="pagination__btn" disabled={page === 1} aria-label="Previous page" onClick={() => onPage(page - 1)}>
        <Icon name="chevron_left" className="icon--sm" /><span className="pagination__label">Previous</span>
      </button>
      {nums}
      <button type="button" className="pagination__btn" disabled={page === totalPages} aria-label="Next page" onClick={() => onPage(page + 1)}>
        <span className="pagination__label">Next</span><Icon name="chevron_right" className="icon--sm" />
      </button>
    </>
  );
}

export function EmptyState({ title, text, children }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon"><Icon name="search_off" /></span>
      <h3 className="text-headline-sm">{title}</h3>
      <p className="empty-state__text">{text}</p>
      {children}
    </div>
  );
}

export function NotFoundSection({ title, text, icon, backUrl, backLabel }) {
  useEffect(() => { document.title = title + " | BacZone"; }, [title]);
  return (
    <section className="section"><div className="container">
      <div className="empty-state empty-state--page">
        <span className="empty-state__icon"><Icon name={icon || "search_off"} /></span>
        <h1 className="text-headline-lg">{title}</h1>
        <p className="empty-state__text">{text}</p>
        <Link className="btn btn--primary" to={backUrl}><Icon name="arrow_back" />{backLabel}</Link>
      </div>
    </div></section>
  );
}

/** Modal with focus trap, Esc to close, scroll lock, focus return (same behaviour as the original). */
export function Modal({ title, eyebrow, size, onClose, children, actions }) {
  const ref = useRef(null);
  const titleId = useRef("modal-title-" + Math.random().toString(36).slice(2)).current;
  useEffect(() => {
    const opener = document.activeElement;
    document.documentElement.classList.add("is-scroll-locked");
    const items = focusables();
    (items[1] || items[0])?.focus();
    return () => {
      document.documentElement.classList.remove("is-scroll-locked");
      opener && opener.focus && opener.focus();
    };
    // eslint-disable-next-line
  }, []);
  function focusables() {
    return Array.from(ref.current.querySelectorAll("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])")).filter((el) => el.offsetParent !== null);
  }
  function onKeyDown(e) {
    if (e.key === "Escape") onClose();
    else if (e.key === "Tab") {
      const items = focusables();
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  return (
    <div className="modal" ref={ref} onKeyDown={onKeyDown}>
      <div className="modal__backdrop" onClick={onClose}></div>
      <div className={"modal__dialog" + (size ? " modal__dialog--" + size : "")} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="modal__close icon-btn" onClick={onClose} aria-label="Close dialog"><Icon name="close" /></button>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2 className="modal__title" id={titleId}>{title}</h2>
        <div className="modal__body">{children}</div>
        {actions ? <div className="modal__actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function useScrollToHash(deps) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const jump = () => { const t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: "instant" }); };
    jump();
    requestAnimationFrame(jump);
    // eslint-disable-next-line
  }, deps || []);
}

export function useTitle(title) {
  useEffect(() => { if (title) document.title = title; }, [title]);
}

export function useMeta(description, canonicalPath) {
  useEffect(() => {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement("meta"); meta.name = "description"; document.head.appendChild(meta); }
    if (description) meta.setAttribute("content", description);
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
    if (canonicalPath !== undefined) link.setAttribute("href", SITE.url + canonicalPath);
  }, [description, canonicalPath]);
}

/** Accessible tabs (arrow/Home/End keys) matching the original behaviour. */
export function Tabs({ tabs, label, panels, selected, onSelect }) {
  const refs = useRef([]);
  function onKeyDown(e, index) {
    let next = null;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next !== null) { e.preventDefault(); onSelect(tabs[next].id); refs.current[next]?.focus(); }
  }
  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist" aria-label={label}>
        {tabs.map((tab, i) => (
          <button key={tab.id} type="button" className="tabs__tab" role="tab" id={"tab-" + tab.id} aria-controls={"panel-" + tab.id}
            aria-selected={selected === tab.id} tabIndex={selected === tab.id ? 0 : -1} ref={(el) => (refs.current[i] = el)}
            onClick={() => onSelect(tab.id)} onKeyDown={(e) => onKeyDown(e, i)}>{tab.label}</button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} className="tabs__panel panel" role="tabpanel" id={"panel-" + tab.id} aria-labelledby={"tab-" + tab.id} tabIndex={0} hidden={selected !== tab.id}>
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
