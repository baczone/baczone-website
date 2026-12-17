import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, TEACHERS, COURSES } from "../data.js";
import { buildUrl, coursesByTeacher, matchesQuery, paginate, sortableName } from "../lib/utils.js";
import { useListing } from "../lib/useListing.js";
import { Icon, Arabic, TeacherCard, UnitCard, ChipGroup, Pagination, EmptyState, subjectOptions } from "../components/ui.jsx";

const PER_PAGE = 6;
const minCoursePrice = (t) => {
  const prices = coursesByTeacher(t.id).map((c) => c.price);
  return prices.length ? Math.min.apply(null, prices) : Infinity;
};
const SORTS = {
  rating: { label: "Highest Rated", compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
  students: { label: "Most Students", compare: (a, b) => b.students - a.students },
  price: { label: "Lowest Course Price", compare: (a, b) => minCoursePrice(a) - minCoursePrice(b) },
  name: { label: "Name (A–Z)", compare: (a, b) => sortableName(a.name).localeCompare(sortableName(b.name)) },
};
const searchFields = (t) =>
  [t.name, t.title, t.specialty, t.bio, SUBJECTS[t.subject].label].concat(t.tags)
    .concat(coursesByTeacher(t.id).map((c) => c.title + " " + (c.arabicTitle || "")));

export default function Courses() {
  const { state, update, reset, qInput, onQ, setPage } = useListing({ sorts: SORTS, defaultSort: "rating", scrollTarget: "#results" });
  const grade = state.grade ? GRADES[state.grade] : null;
  const subject = state.category ? SUBJECTS[state.category] : null;

  const teachers = TEACHERS.filter((t) =>
    (!state.grade || t.grades.indexOf(state.grade) !== -1) &&
    (!state.category || t.subject === state.category) &&
    matchesQuery(searchFields(t), state.q)
  ).sort(SORTS[state.sort].compare);
  const units = COURSES.filter((c) => (!state.grade || c.grade === state.grade) && (!state.category || c.subject === state.category))
    .sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);

  let title;
  if (grade && subject) title = grade.label + " — " + subject.label + " Faculty & Comprehensive Units";
  else if (grade) title = grade.label + " — Faculty & Units Across All Subjects";
  else if (subject) title = subject.label + " — Faculty Across All Secondary Grades";
  else title = "Secondary Faculty & Comprehensive Units";
  const tabParts = [subject ? subject.label : "", grade ? grade.label : ""].filter(Boolean);
  useEffect(() => { document.title = (tabParts.length ? tabParts.join(" – ") + " Courses" : "Courses & Teachers") + " | BacZone"; });
  const scope = [grade ? grade.label : "", subject ? subject.label : ""].filter(Boolean).join(" ") || "every secondary grade and subject";
  const desc = "Certified national instructors for " + scope + ". Compare teachers, open their profiles, and jump straight into their structured course units.";
  const teacherCount = teachers.length + (teachers.length === 1 ? " Certified Teacher Found" : " Certified Teachers Found");
  const unitCount = units.length + (units.length === 1 ? " Active Unit" : " Active Units");
  const resultsTitle = (subject ? subject.shortLabel + " Master Educators" : "Master Educators") + " for " + (grade ? grade.label : "All Grades");

  const pageData = paginate(teachers, state.page, PER_PAGE);
  const from = teachers.length ? (pageData.page - 1) * PER_PAGE + 1 : 0;
  const to = Math.min(pageData.page * PER_PAGE, teachers.length);
  const label = [grade ? grade.shortLabel : "", subject ? subject.shortLabel : ""].filter(Boolean).join(" ");

  const crumbs = [{ label: "Courses", url: "/courses" }];
  if (state.grade) crumbs.push({ label: GRADES[state.grade].label, url: buildUrl("/courses", { grade: state.grade }) });
  if (state.category) crumbs.push({ label: SUBJECTS[state.category].label, url: "" });

  return (
    <main id="main">
<section className="page-top">
            <div className="container">
                <nav className="breadcrumb" aria-label="Breadcrumb">
                    <ol>
                        <li><Link to="/">Home</Link></li>
                        {crumbs.map((crumb, i) => (
                          <li key={i}>{i === crumbs.length - 1 ? <span aria-current="page">{crumb.label}</span> : <Link to={crumb.url}>{crumb.label}</Link>}</li>
                        ))}
                    </ol>
                </nav>

                <div className="page-intro">
                    <div className="page-intro__text">
                        <span className="badge badge--surface"><span className="icon" aria-hidden="true">verified</span> Syllabus Aligned with the Ministry of Education <span>{SITE.academicYear}</span></span>
                        <h1>{title}</h1>
                        <p className="page-intro__desc">{desc}</p>
                    </div>
                    <div className="page-intro__aside">
                        <p className="count-pill" aria-live="polite">
                            <span className="count-pill__dot" aria-hidden="true"></span>
                            <span>{teacherCount}</span>
                            <span className="count-pill__muted">{unitCount}</span>
                        </p>
                        <p className="track-label"><span className="icon icon--sm" aria-hidden="true">menu_book</span> <span>{grade ? <>{grade.track} <Arabic text={"(" + grade.arabicLabel + ")"} /></> : "All Secondary Tracks"}</span></p>
                    </div>
                </div>

                <form className="filter-panel" role="search" aria-label="Filter teachers" onSubmit={(e) => e.preventDefault()}>
                    <div className="filter-panel__row">
                        <label className="inline-field">Target Stage
                            <select className="select" value={state.grade || ""} onChange={(e) => update({ grade: e.target.value || null })}><option value="">All Grades</option>{Object.keys(GRADES).map((k) => <option key={k} value={k}>{GRADES[k].shortLabel + " (" + GRADES[k].arabicLabel + ")"}</option>)}</select>
                        </label>
                        <div className="filter-panel__chips" role="group" aria-label="Subject"><ChipGroup options={subjectOptions()} current={state.category} onSelect={(v) => update({ category: v || null })} /></div>
                    </div>
                    <div className="filter-panel__row">
                        <div className="input-icon filter-panel__search">
                            <span className="icon" aria-hidden="true">search</span>
                            <label className="visually-hidden" htmlFor="course-search">Search teachers and units</label>
                            <input className="input" id="course-search" type="search" value={qInput} onChange={(e) => onQ(e.target.value)} autoComplete="off" placeholder="Search by teacher, topic or unit (e.g. Mahmoud Shaker, Balagha)" />
                        </div>
                        <label className="inline-field">Sort By
                            <select className="select" value={state.sort} onChange={(e) => update({ sort: e.target.value || "rating" })}>{Object.keys(SORTS).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}</select>
                        </label>
                        <button type="button" className="btn btn--outline btn--icon" onClick={reset} aria-label="Reset all filters" title="Reset all filters">
                            <span className="icon" aria-hidden="true">restart_alt</span>
                        </button>
                    </div>
                </form>
            </div>
        </section>
<section className="section section--tight-top" id="results" aria-labelledby="results-title">
            <div className="container">
                <div className="results-bar">
                    <h2 className="results-bar__title" id="results-title"><span className="icon" aria-hidden="true">workspace_premium</span> <span>{resultsTitle}</span></h2>
                    <p className="results-bar__note"><span className="icon icon--sm" aria-hidden="true">verified</span> Certified Ministry Syllabus • <span>{SITE.academicYear}</span></p>
                </div>
                <div className="card-grid teacher-results">
          {teachers.length ? pageData.items.map((t) => <TeacherCard key={t.id} teacher={t} grade={state.grade} />) : (
            <EmptyState title="No teachers match your filters" text="Try another subject or grade, or clear the search to see every certified teacher."><button type="button" className="btn btn--primary" onClick={reset}>Reset All Filters</button></EmptyState>
          )}
        </div>
                <div className="list-footer" hidden={teachers.length === 0}>
                    <p aria-live="polite">{teachers.length ? "Showing " + from + "–" + to + " of " + teachers.length + (teachers.length === 1 ? " teacher" : " teachers") : "No teachers to show"}</p>
                    <nav className="pagination" aria-label="Teacher results pages"><Pagination page={pageData.page} totalPages={pageData.totalPages} onPage={setPage} /></nav>
                </div>
            </div>
        </section>
<section className="section section--tinted" aria-labelledby="units-title" hidden={units.length === 0}>
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Structured Syllabus Directory</span>
                        <h2 id="units-title">{"Popular " + (label ? label + " " : "") + "Units Available Right Now"}</h2>
                    </div>
                    <p className="section-header__desc">Complete course units from the teachers above, each with free sample lessons.</p>
                </div>
                <div className="card-grid units-grid">{units.slice(0, 3).map((c) => <UnitCard key={c.id} course={c} />)}</div>
            </div>
        </section>
<section className="section">
            <div className="container">
                <div className="help-strip">
                    <div className="help-strip__text">
                        <span className="help-strip__icon"><span className="icon" aria-hidden="true">support_agent</span></span>
                        <div>
                            <h2 className="help-strip__title">Can’t find your school teacher or revision unit?</h2>
                            <p>Our academic advisors match students with certified Thanawya teachers across Cairo, Giza, Alexandria, and the Delta governorates.</p>
                        </div>
                    </div>
                    <div className="help-strip__actions">
                        <button type="button" className="btn btn--outline" onClick={reset}>Reset All Filters</button>
                        <a className="btn btn--primary" href={SITE.contact.whatsapp} target="_blank" rel="noopener"><span className="icon" aria-hidden="true">forum</span> Contact Academic Advisor</a>
                    </div>
                </div>
            </div>
        </section>

    </main>
  );
}
