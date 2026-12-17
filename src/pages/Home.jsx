import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE, GRADES, COURSES, TEACHERS, BOOKS, TESTIMONIALS } from "../data.js";
import { buildUrl, featured, formatNumber, hasFreeLesson } from "../lib/utils.js";
import { Icon, Arabic, CourseCard, FacultyCard, BookFeature, ReviewCard } from "../components/ui.jsx";

function GradeCard({ gradeKey }) {
  const grade = GRADES[gradeKey];
  const isFinal = gradeKey === "third";
  const url = buildUrl("/courses", { grade: gradeKey });
  const gradeLabel = "Grade " + grade.gradeNumber + (isFinal ? " • National Final" : "");
  const buttonText = isFinal ? "Explore Thanawya Amma" : "Explore Grade " + grade.gradeNumber;
  return (
    <article className={"grade-card" + (isFinal ? " grade-card--featured" : "")}>
      <span className="grade-card__icon"><Icon name={grade.icon} /></span>
      <div className="grade-card__meta">
        <span>{gradeLabel}</span>
        <span className={"badge " + (isFinal ? "badge--secondary" : "badge--surface")}>{grade.tagline}</span>
      </div>
      <h3 className="grade-card__title">{grade.label}</h3>
      <Arabic text={grade.arabicLabel} className="grade-card__arabic" />
      <p className="grade-card__desc">{grade.description}</p>
      <Link className={"btn " + (isFinal ? "btn--primary" : "btn--secondary") + " btn--block grade-card__cta"} to={url}>{buttonText}<Icon name="arrow_forward" /></Link>
    </article>
  );
}

export default function Home() {
  useEffect(() => { document.title = "BacZone | Thanawya Amma Courses, Teachers & Books"; }, []);
  const featuredCourses = featured(COURSES);
  const sampleCourse = featuredCourses.find(hasFreeLesson) || COURSES.find(hasFreeLesson);
  const sampleUrl = sampleCourse ? buildUrl("/course", { id: sampleCourse.id }) + "#curriculum" : "/courses";
  return (
    <main id="main">
<section className="hero">
            <div className="container hero__grid">
                <div className="hero__content">
                    <p className="hero__pill">
                        <span className="hero__pulse" aria-hidden="true"></span>
                        <span className="hero__pill-label">Your Learning Journey</span>
                        <span className="hero__pill-divider" aria-hidden="true">|</span>
                        <span>Thanawya Amma <span>{SITE.examYear}</span></span>
                    </p>
                    <h1 className="hero__title">Your Journey to Academic <em>Excellence</em> Starts Here.</h1>
                    <p className="hero__lead">Egypt's premier educational ecosystem connecting 1st, 2nd, and 3rd Secondary scholars with vetted national masters, exam-calibrated question banks, and structured academic blueprints.</p>
                    <div className="hero__actions">
                        <a className="btn btn--primary" href="#grades">Explore Courses <span className="icon" aria-hidden="true">arrow_forward</span></a>
                        <a className="btn btn--secondary" href="#teachers"><span className="icon" aria-hidden="true">verified_user</span> Meet Our Teachers</a>
                    </div>
                    <div className="proof-pill">
                        <span className="proof-pill__dots" aria-hidden="true">
                            <span className="proof-pill__dot">{SITE.stats.successRate + "%"}</span>
                            <span className="proof-pill__dot proof-pill__dot--rose">EG</span>
                            <span className="proof-pill__dot proof-pill__dot--deep"><span className="icon">auto_stories</span></span>
                        </span>
                        <span className="proof-pill__text">
                            <strong>Over <span>{formatNumber(SITE.stats.students)}</span> Egyptian Students Enrolled</strong>
                            <span>{SITE.stats.cities.join(" • ")}</span>
                        </span>
                    </div>
                </div>

                <div className="hero__visual">
                    <figure className="hero__frame">
                        
                        <picture>
                            <source type="image/webp" srcSet="/image/academic-1-640.webp 640w, /image/academic-1.webp 1200w" sizes="(max-width: 1024px) min(100vw - 2.5rem, 30rem), 34vw" />
                            <img src="/image/academic-1.jpg" srcSet="/image/academic-1-640.jpg 640w, /image/academic-1.jpg 1200w" sizes="(max-width: 1024px) min(100vw - 2.5rem, 30rem), 34vw" alt="A secondary student taking notes beside a laptop and a stack of textbooks" width="1200" height="800" fetchPriority="high" />
                        </picture>
                        <figcaption className="hero__caption">
                            <span className="hero__caption-tag">Direct Ministry Alignment</span>
                            <span className="hero__caption-text">Calibrated for the new Thanawya Amma bubble-sheet exam format.</span>
                        </figcaption>
                    </figure>
                    <div className="float-stat float-stat--top">
                        <span className="float-stat__icon"><span className="icon" aria-hidden="true">workspace_premium</span></span>
                        <span>
                            <span className="float-stat__value">{SITE.stats.successRate + "%"}</span>
                            <span className="float-stat__label">Thanawya Amma Success</span>
                        </span>
                    </div>
                    <div className="float-stat float-stat--bottom">
                        <span className="float-stat__icon float-stat__icon--rose"><span className="icon" aria-hidden="true">school</span></span>
                        <span>
                            <span className="float-stat__value">{SITE.stats.teachers + "+"}</span>
                            <span className="float-stat__label">Senior National Educators</span>
                        </span>
                    </div>
                </div>
            </div>
        </section>
<section className="section section--tinted" id="grades" aria-labelledby="grades-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Curriculum Pathways</span>
                        <h2 id="grades-title">Choose Your Academic Grade</h2>
                    </div>
                    <p className="section-header__desc">Tailored learning tracks designed for the specific demands of each Egyptian secondary year.</p>
                </div>
                <div className="grade-grid">{Object.keys(GRADES).map((g) => <GradeCard key={g} gradeKey={g} />)}</div>
            </div>
        </section>
<section className="section" aria-labelledby="courses-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Academic Offerings</span>
                        <h2 id="courses-title">Curated Thanawya Courses</h2>
                    </div>
                    <Link className="link-arrow" to="/courses">View all courses <span className="icon" aria-hidden="true">arrow_forward</span></Link>
                </div>
                <div className="card-grid">{featuredCourses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
            </div>
        </section>
<section className="section section--tinted" id="teachers" aria-labelledby="teachers-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Eminent Faculty</span>
                        <h2 id="teachers-title">Learn from Proven Thanawya Masters</h2>
                    </div>
                    <p className="section-header__desc">Senior educators who produce Egypt's top national scorers year after year. <Link className="link-arrow" to="/teachers">All teachers <span className="icon" aria-hidden="true">arrow_forward</span></Link></p>
                </div>
                <div className="card-grid">{featured(TEACHERS).map((t) => <FacultyCard key={t.id} teacher={t} />)}</div>
            </div>
        </section>
<section className="section" aria-labelledby="books-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Physical Textbooks & Summaries</span>
                        <h2 id="books-title">Official BacZone Publications</h2>
                    </div>
                    <Link className="link-arrow" to="/books">View all books <span className="icon" aria-hidden="true">arrow_forward</span></Link>
                </div>
                <div className="card-grid books-grid">{featured(BOOKS).map((b) => <BookFeature key={b.id} book={b} />)}</div>
            </div>
        </section>
<section className="section section--tinted" aria-labelledby="results-title">
            <div className="container">
                <div className="section-header section-header--center">
                    <div className="section-header__text">
                        <span className="eyebrow">Student Journeys</span>
                        <h2 id="results-title">Proven Results From Top Achievers</h2>
                    </div>
                    <p className="section-header__desc">Real feedback from Thanawya Amma students who turned exam stress into university admission.</p>
                </div>
                <div className="card-grid testimonials-grid">{TESTIMONIALS.map((r, i) => <ReviewCard key={i} review={r} />)}</div>
            </div>
        </section>
<section className="section">
            <div className="container">
                <div className="cta-banner">
                    <div className="cta-banner__content">
                        <span className="cta-banner__eyebrow">Start Your Academic Prep</span>
                        <h2 className="cta-banner__title">Ready to Make Your Next Academic Move?</h2>
                        <p className="cta-banner__text">Join over <span>{formatNumber(SITE.stats.students)}</span> secondary students excelling with BacZone. Direct teacher access, structured syllabus mastery, and zero exam panic.</p>
                        <div className="cta-banner__actions">
                            <Link className="btn btn--light" to="/courses">Start Learning Today <span className="icon" aria-hidden="true">arrow_forward</span></Link>
                            
                            <Link className="btn btn--on-dark" to={sampleUrl}>Browse Free Sample Lessons</Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>

    </main>
  );
}
