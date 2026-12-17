import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, BOOKS } from "../data.js";
import { buildUrl, formatNumber, getCourse, getTeacher, coursesByTeacher, coverCandidates } from "../lib/utils.js";
import { videoEmbed } from "../lib/video.js";
import * as Cart from "../lib/cart.js";
import { Icon, Arabic, Price, Rating, Stars, Avatar, ReviewCard, Modal, NotFoundSection, SafeImage, useTitle, useMeta, useScrollToHash } from "../components/ui.jsx";

const OUTCOME_ICONS = ["account_tree", "rule", "edit_note", "crisis_alert"];
function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? hours + "h" + (rest ? " " + rest + "m" : "") : rest + " min";
}

// مشغّل الفيديو: يوتيوب/فيميو/درايف بيتشغّلوا جوه الصفحة، وأي لينك تاني بيفتح في تاب
function InlinePlayer({ url, title }) {
  const embed = videoEmbed(url);
  if (!embed) return null;
  if (embed.kind === "iframe") {
    return (
      <div className="video-embed">
        <iframe src={embed.src} title={title || embed.label} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
  if (embed.kind === "video") {
    return (
      <div className="video-embed">
        <video src={embed.src} controls playsInline preload="metadata" />
      </div>
    );
  }
  return (
    <p className="notice preview-notice"><Icon name="open_in_new" /><span><a className="text-link" href={embed.src} target="_blank" rel="noopener">Open this video in a new tab</a></span></p>
  );
}

export default function Course() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const course = getCourse(params.get("id"));
  const teacher = course ? getTeacher(course.teacherId) : null;
  const [open, setOpen] = useState({ 0: true });
  const [includeBook, setIncludeBook] = useState(false);
  const [preview, setPreview] = useState(null);
  const [player, setPlayer] = useState(null); // فيديو الشهر التعريفي
  useTitle(course ? course.title + " — " + teacher.name + " | BacZone" : null);
  useMeta(course ? course.subtitle + " " + GRADES[course.grade].label + " " + SUBJECTS[course.subject].label + " by " + teacher.name + "." : null, course ? "course?id=" + course.id : undefined);
  useScrollToHash([course && course.id]);
  useEffect(() => { setOpen({ 0: true }); setIncludeBook(false); setPreview(null); setPlayer(null); }, [params.get("id")]);
  useEffect(() => {
    if (!course) return;
    document.body.classList.add("has-sticky-cta");
    return () => document.body.classList.remove("has-sticky-cta");
  }, [course]);

  if (!course) {
    return (
      <main id="main">
        <NotFoundSection title="Course not found" icon="search_off" backUrl="/courses" backLabel="Back to all courses"
          text="This course link is incomplete or the course is no longer available. Browse all courses to find the right unit." />
      </main>
    );
  }

  const grade = GRADES[course.grade];
  const subject = SUBJECTS[course.subject];
  const companionBook = BOOKS.find((b) => b.companionCourseId === course.id);
  const lessons = course.chapters.reduce((list, ch, ci) => list.concat(ch.lessons.map((l, li) => ({ chapterIndex: ci, lessonIndex: li, ...l }))), []);
  const totalMinutes = lessons.reduce((s, l) => s + l.duration, 0);
  const freeLessons = lessons.filter((l) => l.free);
  const firstFree = freeLessons[0];
  const discount = course.oldPrice > course.price ? Math.round(((course.oldPrice - course.price) / course.oldPrice) * 100) : 0;
  const allOpen = course.chapters.every((_, i) => open[i]);
  // لو فيه درس مدفوع مفتوح يبقى المشاهد عنده الكورس (اشتراه أو هو مدرسه أو أدمن)
  const owned = lessons.some((l) => !l.free && !l.locked);
  const lockedCount = lessons.filter((l) => l.locked).length;
  function scrollToPurchase() {
    const target = document.getElementById("purchase");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  let reviews = course.reviews || [];
  let reviewsNote = null;
  if (!reviews.length) {
    reviews = coursesByTeacher(teacher.id).reduce((list, other) => list.concat((other.reviews || []).map((r) => ({ ...r, city: r.city + " • " + other.title }))), []);
    if (reviews.length) reviewsNote = <p className="panel__note"><Icon name="info" className="icon--sm" />No written reviews for this course yet — these are from other courses by {teacher.name}.</p>;
  }

  const addBookIfChecked = () => { if (companionBook && includeBook) Cart.add({ type: "book", id: companionBook.id }, { silent: true }); };
  function enroll() {
    if (!Cart.add({ type: "course", id: course.id }, { silent: true })) return;
    addBookIfChecked();
    navigate("/cart");
  }
  function openPreview(ci, li) { setPreview({ ci, li }); }
  const previewLesson = preview ? course.chapters[preview.ci].lessons[preview.li] : null;
  const upNext = course.chapters[0].lessons.slice(0, 3);

  return (
    <main id="main">
      <section className="page-top">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/courses">Courses</Link></li>
            <li><Link to={buildUrl("/courses", { grade: course.grade })}>{grade.label}</Link></li>
            <li><Link to={buildUrl("/courses", { grade: course.grade, category: course.subject })}>{subject.label}</Link></li>
            <li><span aria-current="page">{course.title}</span></li>
          </ol></nav>
          <div className="detail-layout course-hero">
            <div className="course-hero__main">
              <ul className="tag-list" role="list">
                <li className="badge badge--primary">{grade.shortLabel}</li>
                <li className="badge badge--secondary"><Icon name={subject.icon} />{subject.label}</li>
                <li className="badge badge--surface"><Icon name="verified" />Ministry Aligned {SITE.academicYear}</li>
              </ul>
              <h1 className="course-hero__title">{course.title}</h1>
              {course.arabicTitle ? <Arabic text={course.arabicTitle} className="course-hero__arabic" /> : null}
              <p className="course-hero__lead">{course.subtitle}</p>
              <Link className="instructor-row" to={buildUrl("/teacher", { id: teacher.id })}>
                <Avatar teacher={teacher} />
                <span className="instructor-row__text"><strong>{teacher.name}</strong><span>{teacher.title} • {teacher.experience} Years Experience</span></span>
                <span className="instructor-row__stats"><Rating rating={course.rating} count={course.reviewsCount} countLabel="ratings" /><span>{formatNumber(teacher.students)}+ students</span></span>
              </Link>
              <div className="panel objectives">
                <div className="objectives__head"><h2 className="panel__title">Target Competencies &amp; Exam Objectives</h2><span className="eyebrow">Term Roadmap</span></div>
                <ul className="objectives__list" role="list">
                  {course.outcomes.map((t, i) => <li key={i}><Icon name={OUTCOME_ICONS[i % OUTCOME_ICONS.length]} /><span>{t}</span></li>)}
                </ul>
              </div>
              <ul className="spec-tiles" role="list">
                <li className="spec-tile"><Icon name="smart_display" /><strong>{lessons.length} Lessons</strong>HD &amp; indexed</li>
                <li className="spec-tile"><Icon name="schedule" /><strong>{course.hours} Hours</strong>Total study time</li>
                <li className="spec-tile"><Icon name="menu_book" /><strong>{course.chapters.length} Chapters</strong>Structured units</li>
                <li className="spec-tile"><Icon name="support_agent" /><strong>TA Support</strong>Replies within 2h</li>
              </ul>
            </div>
            <aside className="detail-layout__aside" id="purchase" aria-label="Enrollment">
              <div className="panel purchase">
                <button type="button" className="video-frame" onClick={() => firstFree && openPreview(firstFree.chapterIndex, firstFree.lessonIndex)} aria-label={"Watch free preview: " + (firstFree ? firstFree.title : course.title)}>
                  <SafeImage sources={coverCandidates(course)} alt={course.title} width="640" height="360" fetchPriority="high" />
                  <span className="video-frame__play"><Icon name="play_arrow" /></span>
                  <span className="video-frame__caption"><span>Preview: {firstFree ? firstFree.title : "Lesson 1"}</span><span>HD</span></span>
                </button>
                <div className="purchase__price"><Price price={course.price} oldPrice={course.oldPrice} />{discount ? <span className="badge badge--secondary">{discount}% Off</span> : null}</div>
                <p className="purchase__note">One-time payment • Full access for the {SITE.academicYear} academic year</p>
                <div className="purchase__actions">
                  <button type="button" className="btn btn--primary btn--block" onClick={enroll}><Icon name="bolt" />Enroll Now</button>
                  <button type="button" className="btn btn--secondary btn--block" onClick={() => { Cart.add({ type: "course", id: course.id }); addBookIfChecked(); }}><Icon name="shopping_bag" />Add to Cart</button>
                </div>
                {companionBook ? (
                  <label className="addon">
                    <input type="checkbox" className="addon__check" checked={includeBook} onChange={(e) => setIncludeBook(e.target.checked)} />
                    <span className="addon__text"><strong>Include the printed workbook (+{companionBook.price} EGP)</strong>
                      <Link to={buildUrl("/book", { id: companionBook.id })}>{companionBook.title}</Link> • delivered in 48–72h</span>
                  </label>
                ) : null}
                <ul className="check-list" role="list">
                  <li><Icon name="verified_user" className="icon--sm" /><span><strong>14-day assurance:</strong> full refund if the course doesn&rsquo;t match your syllabus.</span></li>
                  <li><Icon name="devices" className="icon--sm" /><span>Works on the ministry tablet, Android, iOS, Windows and Mac.</span></li>
                  <li><Icon name="update" className="icon--sm" /><span>Free updates if the ministry changes the exam format.</span></li>
                </ul>
                <a className="ask-advisor" href={SITE.contact.whatsapp} target="_blank" rel="noopener"><Icon name="forum" />
                  <span><strong>Questions about the syllabus?</strong> Chat with an academic advisor on WhatsApp</span></a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section" id="curriculum" aria-labelledby="curriculum-title">
        <div className="container">
          <div className="section-header">
            <div className="section-header__text">
              <span className="eyebrow">Structured Syllabus Breakdown</span>
              <h2 id="curriculum-title">Course Curriculum &amp; Module Progression</h2>
              <p className="section-header__desc">Organised to follow the {grade.track} guidelines for {grade.label}.</p>
            </div>
            <dl className="curriculum-stats">
              <div><dd>{course.chapters.length}</dd><dt>Chapters</dt></div>
              <div><dd>{lessons.length}</dd><dt>Lessons</dt></div>
              <div><dd>{formatDuration(totalMinutes)}</dd><dt>Video Time</dt></div>
              <div><dd>{freeLessons.length}</dd><dt>Free Previews</dt></div>
            </dl>
          </div>
          <div className="curriculum-tools">
            <button type="button" className="link-arrow" aria-expanded={allOpen} onClick={() => {
              const next = {}; course.chapters.forEach((_, i) => (next[i] = !allOpen)); setOpen(next);
            }}><Icon name="unfold_more" /><span>{allOpen ? "Collapse all chapters" : "Expand all chapters"}</span></button>
          </div>
          <div className="accordion curriculum">
            {course.chapters.map((chapter, ci) => {
              const minutes = chapter.lessons.reduce((s, l) => s + l.duration, 0);
              const panelId = "chapter-" + ci;
              const isOpen = !!open[ci];
              return (
                <div className="accordion__item" key={ci}>
                  <h3><button type="button" className="accordion__toggle" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpen({ ...open, [ci]: !isOpen })}>
                    <span className="accordion__num">{String(ci + 1).padStart(2, "0")}</span>
                    <span className="accordion__heading"><span className="accordion__title">Chapter {ci + 1}: {chapter.title}</span>
                      <span className="accordion__meta">{chapter.lessons.length} lessons • {formatDuration(minutes)}</span></span>
                    <Icon name="expand_more" className="accordion__chevron" />
                  </button></h3>
                  <div className="accordion__panel" id={panelId} hidden={!isOpen}>
                    {chapter.poster || chapter.description || chapter.videoUrl ? (
                      <div className="chapter-intro">
                        {chapter.poster ? <SafeImage className="chapter-intro__poster" sources={[chapter.poster].concat(coverCandidates(course))} alt={chapter.title} width="320" height="180" loading="lazy" /> : null}
                        <div className="chapter-intro__text">
                          {chapter.description ? <p className="chapter-intro__desc">{chapter.description}</p> : null}
                          {chapter.videoUrl ? (
                            <button type="button" className="link-arrow" onClick={() => setPlayer({ ci: ci, kind: "month" })}><Icon name="play_circle" />Month intro video<Icon name="arrow_forward" /></button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                    <ul className="lesson-list" role="list">
                      {chapter.lessons.map((lesson, li) => (
                        <li key={li} className={"lesson" + (lesson.free ? " lesson--free" : "") + (lesson.locked ? " lesson--locked" : "")}>
                          <Icon name={lesson.free ? "play_circle" : lesson.locked ? "lock" : "play_circle"} />
                          <span className="lesson__title">{ci + 1}.{li + 1} {lesson.title}
                            {lesson.free ? <> <span className="badge badge--primary">Free Preview</span></> : lesson.locked ? <> <span className="badge badge--surface">Locked</span><span className="visually-hidden"> (locked)</span></> : null}</span>
                          <span className="lesson__duration">{lesson.duration} min</span>
                          {lesson.free ? (
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => openPreview(ci, li)}><Icon name="play_arrow" />Watch Free</button>
                          ) : !lesson.locked && lesson.videoUrl ? (
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => openPreview(ci, li)}><Icon name="play_arrow" />Watch</button>
                          ) : (
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => scrollToPurchase()}><Icon name="lock" />Unlock</button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
          {lockedCount ? (
            <p className="locked-note"><Icon name="lock" />
              <span>{lockedCount === 1 ? "1 lesson is locked" : lockedCount + " lessons are locked"}. Buy the course to watch {lockedCount === 1 ? "it" : "them"}.</span>
              <button type="button" className="btn btn--primary btn--sm" onClick={enroll}><Icon name="bolt" />Enroll Now</button></p>
          ) : null}
        </div>
      </section>

      <section className="section section--tinted" aria-labelledby="room-title">
        <div className="container">
          <div className="section-header section-header--center">
            <div className="section-header__text">
              <span className="eyebrow">LMS Learning Experience</span>
              <h2 id="room-title">Calm, Distraction-Free Digital Study Room</h2>
            </div>
            <p className="section-header__desc">Lesson video, printable notes, and the next lessons in one quiet workspace — no ads and no autoplay surprises.</p>
          </div>
          <div className="study-room">
            <div className="study-room__player">
              <div className="study-room__bar"><span className="badge badge--light">Chapter 1</span><span>{course.chapters[0].title}</span></div>
              <div className="video-frame study-room__video">
                <SafeImage sources={coverCandidates(course)} alt={course.title} width="960" height="540" loading="lazy" />
                <span className="video-frame__play"><Icon name="play_arrow" /></span>
              </div>
              <progress className="meter__bar study-room__progress" max="100" value="38" aria-label="Lesson progress (example)"></progress>
            </div>
            <div className="study-room__side">
              <p className="panel__subtitle">Up next</p>
              <ol className="study-room__list" role="list">
                {upNext.map((l, i) => <li key={i}><Icon name={i === 0 ? "play_circle" : "radio_button_unchecked"} /><span>{l.title}<small>{l.duration} min</small></span></li>)}
              </ol>
              <p className="panel__subtitle">Included with every lesson</p>
              <ul className="check-list" role="list">
                <li><Icon name="description" className="icon--sm" /><span>Printable PDF notes</span></li>
                <li><Icon name="quiz" className="icon--sm" /><span>Auto-graded homework quiz</span></li>
                <li><Icon name="forum" className="icon--sm" /><span>Questions answered by teaching assistants</span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-label="Requirements and reviews">
        <div className="container course-bottom">
          <div>
            <span className="eyebrow">Before You Enroll</span>
            <h2 className="course-bottom__title">Course Requirements &amp; Baseline</h2>
            <ul className="requirements" role="list">{course.requirements.map((t, i) => <li key={i}><Icon name="check_circle" /><span>{t}</span></li>)}</ul>
            <div className="guarantee"><Icon name="workspace_premium" />
              <div><strong>BacZone Exam Standard Guarantee</strong>
                <p>Every practice sheet in this course is checked against the current ministry exam blueprint and updated when the format changes.</p></div>
            </div>
          </div>
          <div>
            <div className="course-bottom__head">
              <div><span className="eyebrow">Student Feedback</span><h2 className="course-bottom__title">Verified Student Reviews</h2></div>
              <div className="rating-badge"><strong>{course.rating.toFixed(1)}</strong><Stars rating={course.rating} /><span>{formatNumber(course.reviewsCount)} ratings</span></div>
            </div>
            {reviews.length ? (
              <>
                <div className="stack">{reviews.slice(0, 3).map((r, i) => <ReviewCard key={i} review={r} />)}</div>
                {reviewsNote}
              </>
            ) : <p className="empty-note"><Icon name="rate_review" />Written reviews will appear here after the first term of this course.</p>}
          </div>
        </div>
      </section>

      <div className="sticky-cta" role="region" aria-label="Enroll in this course">
        <span className="sticky-cta__price"><small>Full course</small><Price price={course.price} oldPrice={course.oldPrice} /></span>
        <button type="button" className="btn btn--primary" onClick={enroll}><Icon name="bolt" />Enroll Now</button>
      </div>

      {preview ? (
        <Modal eyebrow={(previewLesson.free ? "Free Preview" : "Lesson") + " • Chapter " + (preview.ci + 1)} title={previewLesson.title} size="wide" onClose={() => setPreview(null)}
          actions={<>
            <button type="button" className="btn btn--outline" onClick={() => setPreview(null)}>Close</button>
            {owned ? null : <button type="button" className="btn btn--primary" onClick={() => { setPreview(null); enroll(); }}><Icon name="bolt" />Enroll in Full Course</button>}
          </>}>
          {previewLesson.videoUrl ? (
            <InlinePlayer url={previewLesson.videoUrl} title={previewLesson.title} />
          ) : (
            <>
              <div className="video-frame">
                <SafeImage sources={coverCandidates(course)} alt="" width="960" height="540" />
                <span className="video-frame__play"><Icon name="play_arrow" /></span>
                <span className="video-frame__caption"><span>{teacher.name}</span><span>{previewLesson.duration} min</span></span>
              </div>
              <p className="notice preview-notice"><Icon name="info" /><span><strong>Demonstration mode:</strong> video streaming isn&rsquo;t connected on this preview site. In the live platform this lesson plays here for free.</span></p>
            </>
          )}
        </Modal>
      ) : null}

      {player ? (
        <Modal eyebrow={"Month " + (player.ci + 1) + " intro"} title={course.chapters[player.ci].title || "Month " + (player.ci + 1)} size="wide" onClose={() => setPlayer(null)}
          actions={<button type="button" className="btn btn--outline" onClick={() => setPlayer(null)}>Close</button>}>
          <InlinePlayer url={course.chapters[player.ci].videoUrl} title={course.chapters[player.ci].title} />
        </Modal>
      ) : null}
    </main>
  );
}
