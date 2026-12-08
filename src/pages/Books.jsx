import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, BOOKS } from "../data.js";
import { formatNumber, getTeacher, matchesQuery, paginate } from "../lib/utils.js";
import { useListing } from "../lib/useListing.js";
import { BookCard, ChipGroup, Pagination, EmptyState, gradeOptions, subjectOptions } from "../components/ui.jsx";

const PER_PAGE = 6;
const SORTS = {
  recommended: { label: "Recommended", compare: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) },
  priceLow: { label: "Price: Low to High", compare: (a, b) => a.price - b.price },
  priceHigh: { label: "Price: High to Low", compare: (a, b) => b.price - a.price },
  name: { label: "Title (A–Z)", compare: (a, b) => a.title.localeCompare(b.title) },
};
const searchFields = (book) => {
  const author = getTeacher(book.teacherId);
  return [book.title, book.note, book.description, SUBJECTS[book.subject].label, author ? author.name : ""].concat(book.features);
};

export default function Books() {
  const { state, update, reset, qInput, onQ, setPage } = useListing({ sorts: SORTS, defaultSort: "recommended", scrollTarget: "#results" });
  const books = BOOKS.filter((b) =>
    (!state.grade || b.grade === state.grade) && (!state.category || b.subject === state.category) && matchesQuery(searchFields(b), state.q)
  ).sort(SORTS[state.sort].compare);
  const filtered = state.grade || state.category;
  const crumbLabel = [state.grade ? GRADES[state.grade].label : "", state.category ? SUBJECTS[state.category].label : ""].filter(Boolean).join(" • ");
  const titleParts = [state.category ? SUBJECTS[state.category].label : "", state.grade ? GRADES[state.grade].label : ""].filter(Boolean);
  useEffect(() => { document.title = (titleParts.length ? titleParts.join(" – ") + " Books" : "Educational Books") + " | BacZone"; });
  const pageData = paginate(books, state.page, PER_PAGE);
  const from = (pageData.page - 1) * PER_PAGE + 1;
  const to = Math.min(pageData.page * PER_PAGE, books.length);

  return (
    <main id="main">
<section className="page-top">
            <div className="container">
                <nav className="breadcrumb" aria-label="Breadcrumb">
                    <ol>
                        <li><Link to="/">Home</Link></li>
                        <li>{filtered ? <Link to="/books">Educational Books</Link> : <span aria-current="page">Educational Books</span>}</li>
                        {filtered ? <li><span aria-current="page">{crumbLabel}</span></li> : null}
                    </ol>
                </nav>

                <div className="books-intro">
                    <div className="page-intro__text">
                        <span className="badge badge--secondary"><span>{SITE.academicYear}</span> Ministry-Accredited Editions</span>
                        <h1 className="page-intro__title--xl">Official BacZone Academic Publications & Exam Handbooks</h1>
                        <p className="page-intro__desc">Printed study guides, ministry-calibrated question banks, and annotated solution keys written by Egypt’s senior Thanawya Amma inspectors and subject teachers.</p>
                    </div>
                    <div className="info-tiles">
                        <p className="info-tile"><span className="icon" aria-hidden="true">local_shipping</span><span><small>Fast Courier</small><span>{SITE.stats.governorates}</span> Governorates</span></p>
                        <p className="info-tile"><span className="icon" aria-hidden="true">workspace_premium</span><span><small>Authentic</small>100% Verified</span></p>
                    </div>
                </div>

                <form className="filter-panel" role="search" aria-label="Filter books" onSubmit={(e) => e.preventDefault()}>
                    <div className="filter-panel__row">
                        <div className="input-icon filter-panel__search">
                            <span className="icon" aria-hidden="true">search</span>
                            <label className="visually-hidden" htmlFor="book-search">Search books</label>
                            <input className="input" id="book-search" type="search" value={qInput} onChange={(e) => onQ(e.target.value)} autoComplete="off" placeholder="Search by title, author, subject or keyword (e.g. Al-Manar, Mechanics)" />
                        </div>
                        <label className="inline-field">Sort By
                            <select className="select" value={state.sort} onChange={(e) => update({ sort: e.target.value || "recommended" })}>{Object.keys(SORTS).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}</select>
                        </label>
                    </div>
                    <div className="filter-panel__group">
                        <span className="filter-panel__label" id="stage-label">Academic Stage</span>
                        <div className="filter-panel__chips" role="group" aria-labelledby="stage-label"><ChipGroup options={gradeOptions()} current={state.grade} onSelect={(v) => update({ grade: v || null })} /></div>
                    </div>
                    <div className="filter-panel__group">
                        <span className="filter-panel__label" id="subject-label">Subject</span>
                        <div className="filter-panel__chips" role="group" aria-labelledby="subject-label"><ChipGroup options={subjectOptions()} current={state.category} onSelect={(v) => update({ category: v || null })} /></div>
                        <button type="button" className="filter-panel__reset" onClick={reset}>Reset Filters</button>
                    </div>
                </form>
            </div>
        </section>
<section className="section section--tight-top" id="results" aria-labelledby="results-title">
            <div className="container">
                <div className="results-bar">
                    <h2 className="results-bar__count" id="results-title" aria-live="polite">{"Showing " + books.length + " Official Ministry-Aligned " + (books.length === 1 ? "Publication" : "Publications")}</h2>
                    <p className="results-bar__note"><span className="icon icon--sm" aria-hidden="true">menu_book</span> Printed on 80gsm ivory paper for eye comfort</p>
                </div>
                <div className="card-grid book-grid">
          {books.length ? pageData.items.map((b) => <BookCard key={b.id} book={b} />) : (
            <EmptyState title="No books match your filters" text="Try another stage or subject, or clear the search."><button type="button" className="btn btn--primary" onClick={reset}>Reset Filters</button></EmptyState>
          )}
        </div>
                <div className="list-footer" hidden={books.length === 0}>
                    <p>{"Showing " + from + "–" + to + " of " + books.length + " official books"}</p>
                    <nav className="pagination" aria-label="Book results pages"><Pagination page={pageData.page} totalPages={pageData.totalPages} onPage={setPage} /></nav>
                </div>
            </div>
        </section>
<section className="section section--tight-top" aria-labelledby="delivery-title">
            <div className="container">
                <div className="delivery">
                    <div className="delivery__text">
                        <span className="eyebrow"><span className="icon icon--sm" aria-hidden="true">local_shipping</span> Express Logistics Partnership</span>
                        <h2 id="delivery-title">Nationwide doorstep delivery across all <span>{SITE.stats.governorates}</span> Egyptian governorates within 48 to 72 hours</h2>
                        <p>Every book is sealed in moisture-proof, tamper-evident packaging and printed under licence from its author. Inspect your books before paying with cash on delivery.</p>
                    </div>
                    <ul className="delivery__tiles" role="list">
                        <li className="delivery__tile">
                            <span className="delivery__icon"><span className="icon" aria-hidden="true">inventory_2</span></span>
                            <strong>Tamper-Proof Box</strong>
                            <span>Sealed protective packaging</span>
                        </li>
                        <li className="delivery__tile">
                            <span className="delivery__icon"><span className="icon" aria-hidden="true">verified</span></span>
                            <strong>Verified Print</strong>
                            <span>Author royalties paid directly</span>
                        </li>
                        <li className="delivery__tile">
                            <span className="delivery__icon"><span className="icon" aria-hidden="true">payments</span></span>
                            <strong>Fawry & COD</strong>
                            <span>Pay online or at your door</span>
                        </li>
                    </ul>
                </div>
            </div>
        </section>

    </main>
  );
}
