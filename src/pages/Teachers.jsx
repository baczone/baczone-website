import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, TEACHERS } from "../data.js";
import { formatNumber, matchesQuery, paginate, sortableName } from "../lib/utils.js";
import { useListing } from "../lib/useListing.js";
import { Icon, TeacherTile, ChipGroup, Pagination, EmptyState, gradeOptions, subjectOptions } from "../components/ui.jsx";

const PER_PAGE = 6;
const SORTS = {
  rating: { label: "Highest Rated", compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
  experience: { label: "Most Experienced", compare: (a, b) => b.experience - a.experience },
  students: { label: "Most Students", compare: (a, b) => b.students - a.students },
  name: { label: "Name (A–Z)", compare: (a, b) => sortableName(a.name).localeCompare(sortableName(b.name)) },
};
const searchFields = (t) => [t.name, t.title, t.specialty, t.bio, SUBJECTS[t.subject].label].concat(t.tags);

export default function Teachers() {
  const { state, update, reset, qInput, onQ, setPage } = useListing({ sorts: SORTS, defaultSort: "rating", scrollTarget: "#results" });
  const teachers = TEACHERS.filter((t) =>
    (!state.grade || t.grades.indexOf(state.grade) !== -1) &&
    (!state.category || t.subject === state.category) &&
    matchesQuery(searchFields(t), state.q)
  ).sort(SORTS[state.sort].compare);

  const subjectPart = state.category ? SUBJECTS[state.category].shortLabel + " " : "";
  const gradePart = state.grade ? " for " + GRADES[state.grade].shortLabel : "";
  const countText = "Showing " + teachers.length + " Certified " + subjectPart + (teachers.length === 1 ? "Teacher" : "Teachers") + gradePart;
  const titleParts = [state.category ? SUBJECTS[state.category].label : "", state.grade ? GRADES[state.grade].label : ""].filter(Boolean);
  useEffect(() => { document.title = (titleParts.length ? titleParts.join(" – ") + " Teachers" : "Our Teachers") + " | BacZone"; });

  const pageData = paginate(teachers, state.page, PER_PAGE);
  const from = (pageData.page - 1) * PER_PAGE + 1;
  const to = Math.min(pageData.page * PER_PAGE, teachers.length);

  return (
    <main id="main">
<section className="page-top">
            <div className="container">
                <nav className="breadcrumb" aria-label="Breadcrumb">
                    <ol>
                        <li><Link to="/">Home</Link></li>
                        <li><span aria-current="page">Teachers</span></li>
                    </ol>
                </nav>

                <div className="page-intro page-intro--hero">
                    <div className="page-intro__text">
                        <span className="badge badge--light"><span className="icon" aria-hidden="true">verified</span> Accredited Academic Faculty</span>
                        <h1 className="page-intro__title--xl">Meet Our Distinguished Secondary Teachers</h1>
                        <p className="page-intro__desc">Learn directly from Egypt’s renowned educators: authors of leading Thanawya revision books and university lecturers dedicated to your national exam success.</p>
                        <dl className="hero-stats">
                            <div><dt>Senior Educators</dt><dd>{SITE.stats.teachers + "+"}</dd></div>
                            <div><dt>Exam Pass Rate</dt><dd>{SITE.stats.successRate + "%"}</dd></div>
                            <div><dt>Active Students</dt><dd>{formatNumber(SITE.stats.students) + "+"}</dd></div>
                        </dl>
                    </div>
                </div>

                <form className="filter-panel" role="search" aria-label="Filter teachers" onSubmit={(e) => e.preventDefault()}>
                    <div className="filter-panel__row">
                        <div className="input-icon filter-panel__search">
                            <span className="icon" aria-hidden="true">search</span>
                            <label className="visually-hidden" htmlFor="teacher-search">Search teachers</label>
                            <input className="input" id="teacher-search" type="search" value={qInput} onChange={(e) => onQ(e.target.value)} autoComplete="off" placeholder="Search teacher by name or specialty..." />
                        </div>
                        <label className="inline-field"><span className="icon icon--sm" aria-hidden="true">sort</span> Sort by
                            <select className="select" value={state.sort} onChange={(e) => update({ sort: e.target.value || "rating" })}>{Object.keys(SORTS).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}</select>
                        </label>
                    </div>
                    <div className="filter-panel__group">
                        <span className="filter-panel__label" id="grade-label">Grade</span>
                        <div className="filter-panel__chips" role="group" aria-labelledby="grade-label"><ChipGroup options={gradeOptions()} current={state.grade} onSelect={(v) => update({ grade: v || null })} /></div>
                    </div>
                    <div className="filter-panel__group">
                        <span className="filter-panel__label" id="subject-label">Subject</span>
                        <div className="filter-panel__chips" role="group" aria-labelledby="subject-label"><ChipGroup options={subjectOptions()} current={state.category} onSelect={(v) => update({ category: v || null })} /></div>
                    </div>
                </form>
            </div>
        </section>
<section className="section section--tight-top" id="results" aria-labelledby="results-title">
            <div className="container">
                <div className="results-bar">
                    <h2 className="results-bar__count" id="results-title" aria-live="polite">{countText}</h2>
                    <p className="badge badge--light"><span className="icon" aria-hidden="true">shield</span> Ministry of Education Verified</p>
                </div>
                <div className="card-grid teacher-grid">
          {teachers.length ? pageData.items.map((t) => <TeacherTile key={t.id} teacher={t} />) : (
            <EmptyState title="No teachers match your search" text="Try a different name, subject or grade."><button type="button" className="btn btn--primary" onClick={reset}>Show All Teachers</button></EmptyState>
          )}
        </div>
                <div className="list-footer" hidden={teachers.length === 0}>
                    <p>{"Showing " + from + "–" + to + " of " + teachers.length + " teachers"}</p>
                    <nav className="pagination" aria-label="Teacher directory pages"><Pagination page={pageData.page} totalPages={pageData.totalPages} onPage={setPage} /></nav>
                </div>
            </div>
        </section>
<section className="section section--tight-top">
            <div className="container">
                <div className="help-strip">
                    <div className="help-strip__text">
                        <span className="help-strip__icon"><span className="icon" aria-hidden="true">school</span></span>
                        <div>
                            <h2 className="help-strip__title">Are you a certified secondary stage educator?</h2>
                            <p>Join BacZone’s vetted nationwide faculty network and reach thousands of dedicated students.</p>
                        </div>
                    </div>
                    <div className="help-strip__actions">
                        <a className="btn btn--secondary" href={"mailto:" + SITE.contact.email + "?subject=Teacher%20Application"}>Apply as Teacher</a>
                    </div>
                </div>
            </div>
        </section>

    </main>
  );
}
