import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, BOOKS } from "../data.js";
import { buildUrl, getBook, getCourse, getTeacher } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";
import { Icon, Price, Rating, Avatar, BookCard, NotFoundSection, Tabs, useTitle, useMeta } from "../components/ui.jsx";

const MAX_QTY = 10;
const pad = (n) => String(n).padStart(2, "0");

export default function Book() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const book = getBook(params.get("id"));
  const [tab, setTab] = useState("synopsis");
  const [qty, setQtyState] = useState(1);
  const author = book ? getTeacher(book.teacherId) : null;
  useTitle(book ? book.title + " — " + author.name + " | BacZone" : null);
  useMeta(book ? book.description : null, book ? "book?id=" + book.id : undefined);
  useEffect(() => { setTab("synopsis"); setQtyState(1); }, [params.get("id")]);
  useEffect(() => {
    if (!book) return;
    document.body.classList.add("has-sticky-cta");
    return () => document.body.classList.remove("has-sticky-cta");
  }, [book]);

  if (!book) {
    return (
      <main id="main">
        <NotFoundSection title="Book not found" icon="menu_book" backUrl="/books" backLabel="Back to all books"
          text="This book link is incomplete or the edition is no longer available. Browse all books to find the right one." />
      </main>
    );
  }

  const grade = GRADES[book.grade];
  const subject = SUBJECTS[book.subject];
  const course = book.companionCourseId ? getCourse(book.companionCourseId) : null;
  const discount = book.oldPrice > book.price ? Math.round(((book.oldPrice - book.price) / book.oldPrice) * 100) : 0;
  const booksUrl = buildUrl("/books", { grade: book.grade });
  const related = BOOKS.filter((o) => o.id !== book.id && o.grade === book.grade)
    .sort((a, b) => (b.subject === book.subject ? 1 : 0) - (a.subject === book.subject ? 1 : 0)).slice(0, 3);
  const setQty = (v) => setQtyState(Math.min(MAX_QTY, Math.max(1, parseInt(v, 10) || 1)));

  function openTab(id) {
    setTab(id);
    requestAnimationFrame(() => { const el = document.getElementById("tab-" + id); if (el) el.scrollIntoView({ block: "center" }); });
  }

  const tabs = [
    { id: "synopsis", label: "Book Synopsis" },
    { id: "topics", label: "Key Topics Covered" },
    { id: "delivery", label: "Delivery & Returns" },
  ];
  const panels = {
    synopsis: (
      <>
        <h2 className="panel__title">About This Edition</h2>
        <p className="prose">{book.description}</p>
        <p className="prose">Written by {author.name} ({author.title}) for {grade.label} {subject.label}, aligned with the {SITE.academicYear} ministry exam blueprint. {book.note}.</p>
        <ul className="feature-tiles" role="list">
          {book.features.map((f, i) => <li key={i} className="feature-tile"><Icon name={["account_tree", "quiz", "task_alt"][i % 3]} /><span>{f}</span></li>)}
        </ul>
      </>
    ),
    topics: (
      <>
        <h2 className="panel__title">Key Topics Covered</h2>
        {course ? <p className="prose">The book follows the same chapters as <Link className="text-link" to={buildUrl("/course", { id: course.id })}>{course.title}</Link>.</p> : null}
        <ol className="topic-list" role="list">
          {course
            ? course.chapters.map((ch, i) => (
                <li key={i} className="topic"><span className="topic__num">{pad(i + 1)}</span><div><strong>{ch.title}</strong><span>{ch.lessons.map((l) => l.title).join(" • ")}</span></div></li>
              ))
            : book.features.map((f, i) => (
                <li key={i} className="topic"><span className="topic__num">{pad(i + 1)}</span><div><strong>{f}</strong></div></li>
              ))}
        </ol>
      </>
    ),
    delivery: (
      <>
        <h2 className="panel__title">Delivery &amp; Returns</h2>
        <ul className="check-list check-list--lg" role="list">
          <li><Icon name="schedule" className="icon--sm" /><span><strong>48 hours</strong> to Greater Cairo, Giza and Alexandria; <strong>72 hours</strong> to the rest of Egypt&rsquo;s {SITE.stats.governorates} governorates.</span></li>
          <li><Icon name="payments" className="icon--sm" /><span>Pay online with Fawry, a mobile wallet or card, or cash on delivery.</span></li>
          <li><Icon name="inventory_2" className="icon--sm" /><span>Shipped in moisture-proof, tamper-evident packaging.</span></li>
          <li><Icon name="autorenew" className="icon--sm" /><span>Damaged or misprinted copies are replaced free within 7 days.</span></li>
        </ul>
      </>
    ),
  };

  const lessonCount = course ? course.chapters.reduce((s, c) => s + c.lessons.length, 0) : 0;
  const courseUrl = course ? buildUrl("/course", { id: course.id }) : "";

  return (
    <main id="main">
      <section className="page-top">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/books">Educational Books</Link></li>
            <li><Link to={booksUrl}>{grade.label}</Link></li>
            <li><span aria-current="page">{book.title}</span></li>
          </ol></nav>
          <div className="book-hero">
            <div className="book-hero__gallery">
              <div className="panel book-hero__cover-panel">
                <span className="badge badge--secondary"><Icon name="verified" />{SITE.examYear} Official Edition</span>
                <img className="book-hero__cover" src={book.image} alt={"Cover of " + book.title} width="480" height="640" fetchPriority="high" />
                <div className="book-hero__quick">
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => openTab("topics")}><Icon name="toc" />Key Topics</button>
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => openTab("delivery")}><Icon name="local_shipping" />Delivery Info</button>
                </div>
              </div>
              <ul className="check-list panel" role="list">
                <li><Icon name="verified_user" className="icon--sm" /><span><strong>100% authentic, ministry-aligned:</strong> security watermark printed on page 1.</span></li>
                <li><Icon name="autorenew" className="icon--sm" /><span><strong>Free replacement:</strong> we reship immediately if a copy arrives damaged.</span></li>
              </ul>
            </div>
            <div className="book-hero__info">
              <ul className="tag-list" role="list">
                <li className="badge badge--primary">{grade.shortLabel}</li>
                <li className="badge badge--secondary"><Icon name={subject.icon} />{subject.label}</li>
                <li className="badge badge--surface">{book.badge}</li>
              </ul>
              <h1 className="book-hero__title">{book.title}</h1>
              <Link className="instructor-row" to={buildUrl("/teacher", { id: author.id })}>
                <Avatar teacher={author} />
                <span className="instructor-row__text"><strong>{author.name}</strong><span>{author.title}</span></span>
                <span className="instructor-row__stats"><Rating rating={author.rating} count={author.reviews} countLabel="teacher reviews" /></span>
              </Link>
              <ul className="spec-tiles" role="list">
                <li className="spec-tile"><Icon name="auto_stories" /><strong>{book.pages} Pages</strong>Ivory 80gsm paper</li>
                {book.features.map((f, i) => <li key={i} className="spec-tile"><Icon name={["qr_code_2", "fact_check", "edit_note"][i % 3]} /><strong>{f}</strong></li>)}
              </ul>
              <div className="panel buy-box">
                <div className="buy-box__top">
                  <div className="purchase__price"><Price price={book.price} oldPrice={book.oldPrice} />{discount ? <span className="badge badge--secondary">{discount}% Off</span> : null}</div>
                  <span className="book-card__stock"><Icon name="check_circle" className="icon--sm" />In stock for immediate delivery</span>
                </div>
                <p className="buy-box__delivery"><Icon name="local_shipping" /><span><strong>Doorstep delivery:</strong> Greater Cairo, Giza &amp; Alexandria in 48 hours; Delta and Upper Egypt in 72 hours. Delivery fee {SITE.deliveryFee} EGP per order.</span></p>
                <div className="buy-box__actions">
                  <div className="qty" role="group" aria-label="Quantity">
                    <button type="button" className="qty__btn" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Icon name="remove" /></button>
                    <input className="qty__input" id="book-qty" type="number" inputMode="numeric" min="1" max={MAX_QTY} value={qty} aria-label="Quantity" onChange={(e) => setQtyState(e.target.value === "" ? "" : e.target.value)} onBlur={(e) => setQty(e.target.value)} />
                    <button type="button" className="qty__btn" aria-label="Increase quantity" disabled={qty >= MAX_QTY} onClick={() => setQty(Number(qty) + 1)}><Icon name="add" /></button>
                  </div>
                  <button type="button" className="btn btn--secondary" onClick={() => Cart.add({ type: "book", id: book.id, qty })}><Icon name="shopping_bag" />Add to Cart</button>
                  <button type="button" className="btn btn--primary" data-buy-now onClick={() => { if (!Cart.add({ type: "book", id: book.id, qty }, { silent: true })) return; navigate("/cart"); }}><Icon name="bolt" />Buy Now</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight-top"><div className="container book-tabs">
        <Tabs tabs={tabs} label="Book information" panels={panels} selected={tab} onSelect={setTab} />
      </div></section>

      {course ? (
        <>
          <section className="section section--tinted" aria-labelledby="hybrid-title">
            <div className="container hybrid">
              <div className="hybrid__text">
                <span className="badge badge--light"><Icon name="qr_code_scanner" />Hybrid Learning</span>
                <h2 id="hybrid-title">Printed Rigour Meets On-Demand Video Explanations</h2>
                <p>Difficult sections in this book link to {author.name}&rsquo;s video lessons in the companion course. Scan the QR code with any phone or the ministry tablet to open the explanation instantly.</p>
                <dl className="hybrid__stats">
                  <div><dd>{lessonCount}</dd><dt>Companion video lessons</dt></div>
                  <div><dd>{course.hours}h</dd><dt>Of guided explanation</dt></div>
                  <div><dd>0</dd><dt>Ads, ever</dt></div>
                </dl>
              </div>
              <Link className="video-frame hybrid__video" to={courseUrl + "#curriculum"} aria-label="Open the companion course curriculum">
                <img src={course.image} alt="" width="640" height="360" loading="lazy" />
                <span className="video-frame__play"><Icon name="play_arrow" /></span>
                <span className="video-frame__caption"><span>{course.chapters[0].lessons[0].title}</span><span>Free preview</span></span>
              </Link>
            </div>
          </section>
          <section className="section" aria-labelledby="bundle-title">
            <div className="container">
              <div className="bundle">
                <div className="bundle__items">
                  <span className="badge badge--secondary">Student Recommended Bundle</span>
                  <h2 id="bundle-title" className="bundle__title">Frequently Purchased Together</h2>
                  <div className="bundle__row">
                    <div className="bundle__item"><img src={book.image} alt="" width="60" height="80" loading="lazy" />
                      <span><small>This book</small><strong>{book.title}</strong>{book.price} EGP • Printed</span></div>
                    <span className="bundle__plus" aria-hidden="true"><Icon name="add" /></span>
                    <Link className="bundle__item" to={courseUrl}><span className="bundle__icon"><Icon name="smart_display" /></span>
                      <span><small>Companion course</small><strong>{course.title}</strong>{course.price} EGP • {lessonCount} video lessons</span></Link>
                  </div>
                </div>
                <div className="bundle__total">
                  <span className="course-card__label">Combined price</span>
                  <Price price={book.price + course.price} />
                  <p>Both items in one order — the course unlocks as soon as you pay.</p>
                  <button type="button" className="btn btn--primary btn--block" onClick={() => {
                    if (!Cart.add({ type: "book", id: book.id }, { silent: true })) return;
                    Cart.add({ type: "course", id: course.id }, { silent: true });
                    Cart.toast({ title: book.title + " + " + course.title, message: "added to your cart", icon: "library_add" });
                  }}><Icon name="library_add" />Add Both to Cart</button>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : null}

      {related.length ? (
        <section className="section section--tight-top" aria-labelledby="related-title">
          <div className="container">
            <div className="section-header">
              <div className="section-header__text">
                <span className="eyebrow">Recommended Curricula</span>
                <h2 id="related-title">Companion Publications for {grade.shortLabel}</h2>
              </div>
              <Link className="link-arrow" to={booksUrl}>View all {grade.shortLabel} books<Icon name="arrow_forward" /></Link>
            </div>
            <div className="card-grid related-books">{related.map((b) => <BookCard key={b.id} book={b} />)}</div>
          </div>
        </section>
      ) : null}

      <div className="sticky-cta" role="region" aria-label="Buy this book">
        <span className="sticky-cta__price"><small>Printed book</small><Price price={book.price} oldPrice={book.oldPrice} /></span>
        <button type="button" className="btn btn--primary" onClick={() => Cart.add({ type: "book", id: book.id, qty })}><Icon name="shopping_bag" />Add to Cart</button>
      </div>
    </main>
  );
}
