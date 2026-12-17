import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, TESTIMONIALS } from "../data.js";
import { buildUrl, formatNumber, getTeacher, coursesByTeacher, booksByTeacher, validGrade } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";
import { Icon, Price, Stars, CourseCard, ReviewCard, NotFoundSection, Tabs, useTitle, useMeta, useScrollToHash } from "../components/ui.jsx";

const HIGHLIGHT_ICONS = ["account_tree", "insights", "co_present"];
const TABS = [
  { id: "about", label: "About Instructor" },
  { id: "method", label: "Teaching Method" },
  { id: "background", label: "Background" },
  { id: "grades", label: "Grades & Subjects" },
];

function share(teacher, profileUrl) {
  const url = new URL(profileUrl, window.location.href).href;
  if (navigator.share) { navigator.share({ title: teacher.name + " on BacZone", url }).catch(() => {}); return; }
  const done = (copied) => Cart.toast({
    eyebrow: copied ? "Link Copied" : "Share", icon: "link", title: teacher.name,
    message: copied ? "profile link copied to your clipboard" : "— copy this link: " + url,
  });
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => done(true), () => done(false));
  else done(false);
}

export default function Teacher() {
  const [params] = useSearchParams();
  const teacher = getTeacher(params.get("id"));
  const [tab, setTab] = useState("about");
  const subject = teacher ? SUBJECTS[teacher.subject] : null;
  useTitle(teacher ? teacher.name + " — " + subject.label + " Teacher | BacZone" : null);
  useMeta(teacher ? teacher.name + ", " + teacher.title + ". " + teacher.bio : null, teacher ? "teacher?id=" + teacher.id : undefined);
  useScrollToHash([teacher && teacher.id]);

  if (!teacher) {
    return (
      <main id="main">
        <NotFoundSection title="Teacher not found" icon="person_search" backUrl="/teachers" backLabel="Back to all teachers"
          text="This profile link is incomplete or the teacher is no longer listed. Browse the full directory to find the right teacher." />
      </main>
    );
  }

  const selectedGrade = validGrade(params.get("grade"));
  const courses = coursesByTeacher(teacher.id);
  const books = booksByTeacher(teacher.id);
  const profileUrl = buildUrl("/teacher", { id: teacher.id });
  const reviews = courses
    .reduce((list, course) => list.concat((course.reviews || []).map((r) => ({ ...r, city: r.city + " • " + course.title }))), [])
    .concat(TESTIMONIALS.filter((i) => i.teacherId === teacher.id))
    .filter((review, index, list) => list.findIndex((o) => o.name === review.name) === index);

  const book = books.find((b) => b.grade === selectedGrade) || books[0];
  const bookUrl = book ? buildUrl("/book", { id: book.id }) : "";
  const gradeMatches = selectedGrade ? courses.filter((c) => c.grade === selectedGrade) : [];
  const ordered = courses.slice().sort((a, b) => (b.grade === selectedGrade ? 1 : 0) - (a.grade === selectedGrade ? 1 : 0));
  const shortName = teacher.name.replace(/^(Mr|Ms|Mrs|Dr|Prof|Eng)\.\s*/, "");

  const panels = {
    about: (
      <>
        <h2 className="panel__title">Scholarly Vision &amp; Student Guidance</h2>
        <p className="prose">{teacher.about}</p>
        <ul className="feature-tiles" role="list">
          {teacher.highlights.map((text, i) => <li key={i} className="feature-tile"><Icon name={HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length]} /><span>{text}</span></li>)}
        </ul>
      </>
    ),
    method: (
      <>
        <h2 className="panel__title">How {shortName} Teaches</h2>
        <ul className="check-list check-list--lg" role="list">
          {teacher.highlights.map((text, i) => <li key={i}><Icon name="check_circle" className="icon--sm" /><span>{text}</span></li>)}
        </ul>
        <p className="panel__subtitle">Focus areas</p>
        <ul className="tag-list" role="list">{teacher.tags.map((t) => <li key={t} className="tag">{t}</li>)}</ul>
      </>
    ),
    background: (
      <>
        <h2 className="panel__title">Academic Background</h2>
        {teacher.timeline && teacher.timeline.length ? (
          <ol className="timeline" role="list">
            {teacher.timeline.map((item, i) => (
              <li key={i} className="timeline__item"><span className="timeline__year">{item.year}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></li>
            ))}
          </ol>
        ) : (
          <dl className="facts">
            <div><dt>Current role</dt><dd>{teacher.title}</dd></div>
            <div><dt>Specialty</dt><dd>{teacher.specialty}</dd></div>
            <div><dt>Teaching experience</dt><dd>{teacher.experience} years</dd></div>
            <div><dt>Students taught on BacZone</dt><dd>{formatNumber(teacher.students)}+</dd></div>
          </dl>
        )}
      </>
    ),
    grades: (
      <>
        <h2 className="panel__title">Grades &amp; Subjects</h2>
        <ul className="grade-links" role="list">
          {Object.keys(GRADES).map((g) => {
            const teaches = teacher.grades.indexOf(g) !== -1;
            const count = courses.filter((c) => c.grade === g).length;
            return (
              <li key={g} className={"grade-link" + (teaches ? "" : " grade-link--off")}>
                <Icon name={GRADES[g].icon} />
                <div><strong>{GRADES[g].label}</strong>
                  <span>{teaches ? count + (count === 1 ? " course" : " courses") + " • " + subject.label : "Not currently teaching this grade"}</span></div>
                {teaches ? <Link className="link-arrow" to={buildUrl("/courses", { grade: g, category: teacher.subject })}>Compare teachers<Icon name="arrow_forward" /></Link> : null}
              </li>
            );
          })}
        </ul>
      </>
    ),
  };

  return (
    <main id="main">
      <section className="page-top">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/teachers">Teachers</Link></li>
            <li><span aria-current="page">{teacher.name}</span></li>
          </ol></nav>
          <div className="profile-hero">
            <div className="profile-hero__photo">
              <img src={teacher.image} alt={"Portrait of " + teacher.name} width="400" height="400" fetchPriority="high" />
              <span className="profile-hero__verified"><Icon name="verified" className="icon--sm" />Verified Educator</span>
            </div>
            <div className="profile-hero__body">
              <ul className="tag-list" role="list">
                <li className="badge badge--secondary"><Icon name="history_edu" />{teacher.experience}+ Years Experience</li>
                <li className="badge badge--surface"><Icon name={subject.icon} />{subject.label}</li>
                <li className="badge badge--surface"><Icon name={teacher.badgeIcon} />{teacher.badge}</li>
              </ul>
              <h1>{teacher.name}</h1>
              <p className="profile-hero__role">{teacher.title} • {teacher.specialty}</p>
              <p className="profile-hero__bio">{teacher.bio}</p>
              <div className="profile-hero__actions">
                <a className="btn btn--primary" href="#courses"><Icon name="school" />View Courses</a>
                <a className="btn btn--secondary" href={SITE.contact.whatsapp} target="_blank" rel="noopener"><Icon name="forum" />Ask a Question</a>
                <button type="button" className="btn btn--outline" onClick={() => share(teacher, profileUrl)}><Icon name="share" />Share</button>
              </div>
            </div>
            <dl className="profile-stats">
              <div><dd>{formatNumber(teacher.students)}+</dd><dt>Active Students</dt></div>
              <div><dd>{teacher.rating.toFixed(1)}<Icon name="star" className="profile-stats__star" /></dd><dt>{formatNumber(teacher.reviews)} Reviews</dt></div>
              <div><dd>{courses.length}</dd><dt>{courses.length === 1 ? "Course" : "Courses"} on BacZone</dt></div>
              <div><dd>{teacher.passRate}%</dd><dt>Student Pass Rate</dt></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section section--tight-top"><div className="container detail-layout">
        <div className="detail-layout__main">
          <Tabs tabs={TABS} label={"About " + teacher.name} panels={panels} selected={tab} onSelect={setTab} />
        </div>
        <aside className="detail-layout__aside" aria-label="Companion book and results">
          {book ? (
            <div className="panel companion">
              <span className="badge badge--secondary companion__badge">Official Book {SITE.examYear}</span>
              <div className="companion__head">
                <Link className="companion__cover" to={bookUrl} tabIndex={-1} aria-hidden="true"><img src={book.image} alt="" width="120" height="160" loading="lazy" /></Link>
                <div>
                  <span className="eyebrow">Printed Companion</span>
                  <h2 className="companion__title"><Link to={bookUrl}>{book.title}</Link></h2>
                  <p className="companion__meta">{GRADES[book.grade].shortLabel} • {book.pages} pages</p>
                </div>
              </div>
              <p className="companion__desc">{book.description}</p>
              <div className="companion__price">
                <div><span className="course-card__label">Nationwide Delivery</span><Price price={book.price} oldPrice={book.oldPrice} /></div>
                <span className="badge badge--surface">{book.note}</span>
              </div>
              <button type="button" className="btn btn--primary btn--block" onClick={() => Cart.add({ type: "book", id: book.id, qty: 1 })}><Icon name="local_shipping" />Order Printed Book</button>
            </div>
          ) : null}
          <div className="panel">
            <h2 className="panel__title"><Icon name="monitoring" /> Results Snapshot</h2>
            <div className="stack">
              <div className="meter"><div className="meter__row"><span id="meter-pass">Student pass rate</span><strong>{teacher.passRate}%</strong></div>
                <progress className="meter__bar" max="100" value={teacher.passRate} aria-labelledby="meter-pass"></progress></div>
              <div className="meter"><div className="meter__row"><span id="meter-rating">Average rating</span><strong>{teacher.rating.toFixed(1)} / 5</strong></div>
                <progress className="meter__bar" max="5" value={teacher.rating} aria-labelledby="meter-rating"></progress></div>
            </div>
            <p className="panel__note"><Icon name="verified" className="icon--sm" />Based on {formatNumber(teacher.reviews)} verified student reviews.</p>
          </div>
        </aside>
      </div></section>

      <section className="section section--tinted" id="courses" aria-labelledby="courses-title">
        <div className="container">
          <div className="section-header">
            <div className="section-header__text">
              <span className="eyebrow">Curriculum Units</span>
              <h2 id="courses-title">Courses &amp; Masterclasses</h2>
            </div>
            <p className="section-header__desc">{courses.length}{courses.length === 1 ? " course" : " courses"} by {teacher.name}, each with free sample lessons.</p>
          </div>
          {selectedGrade ? (
            gradeMatches.length ? (
              <p className="notice"><Icon name="bookmark" /><span>Showing {GRADES[selectedGrade].label} courses first — they are marked <strong>Your Grade</strong>.</span></p>
            ) : (
              <p className="notice"><Icon name="info" /><span>{teacher.name} doesn&rsquo;t have a {GRADES[selectedGrade].label} course on BacZone yet. Here are the courses for other grades, or{" "}
                <Link to={buildUrl("/courses", { grade: selectedGrade, category: teacher.subject })}>compare other {GRADES[selectedGrade].label} {subject.label} teachers</Link>.</span></p>
            )
          ) : null}
          <div className="card-grid teacher-courses">
            {ordered.map((c) => <CourseCard key={c.id} course={c} highlight={c.grade === selectedGrade} />)}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="reviews-title">
        <div className="container">
          <div className="section-header">
            <div className="section-header__text">
              <span className="eyebrow">Independent Feedback</span>
              <h2 id="reviews-title">Verified Student Testimonials</h2>
            </div>
            <div className="rating-summary"><Stars rating={teacher.rating} />
              <span><strong>{teacher.rating.toFixed(1)} out of 5</strong> From {formatNumber(teacher.reviews)} student ratings</span></div>
          </div>
          {reviews.length ? (
            <div className="card-grid reviews-grid">{reviews.map((r, i) => <ReviewCard key={i} review={r} />)}</div>
          ) : (
            <p className="empty-note"><Icon name="rate_review" />Written reviews for {teacher.name} will appear here once students complete a course term.</p>
          )}
        </div>
      </section>
    </main>
  );
}
