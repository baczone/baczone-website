import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, COURSES, BOOKS } from "../data.js";
import { buildUrl, formatNumber, formatPrice, getBook, getCourse, getTeacher } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";
import { Icon, Price } from "../components/ui.jsx";

function CartItem({ item }) {
  let meta, info, note;
  if (item.type === "course") {
    const course = getCourse(item.id);
    const lessons = course.chapters.reduce((s, c) => s + c.lessons.length, 0);
    meta = GRADES[course.grade].shortLabel + " • " + SUBJECTS[course.subject].label;
    info = (
      <>
        <span><Icon name="schedule" className="icon--sm" />{course.hours} hours total</span>
        <span><Icon name="smart_display" className="icon--sm" />{lessons} HD lessons</span>
        <span><Icon name="menu_book" className="icon--sm" />{course.chapters.length} chapters</span>
      </>
    );
    note = <span className="cart-item__note"><Icon name="bolt" className="icon--sm" />Instant access after payment</span>;
  } else {
    const book = getBook(item.id);
    meta = "Printed Book • " + GRADES[book.grade].shortLabel + " • " + SUBJECTS[book.subject].label;
    info = (
      <>
        <span><Icon name="auto_stories" className="icon--sm" />{book.pages} pages • {book.note}</span>
        <span><Icon name="local_shipping" className="icon--sm" />Doorstep delivery in 48–72 hours</span>
      </>
    );
    note = <span className="book-card__stock"><Icon name="check_circle" className="icon--sm" />In stock</span>;
  }
  const discount = item.oldPrice > item.price ? Math.round(((item.oldPrice - item.price) / item.oldPrice) * 100) : 0;
  const qtyControl = item.type === "book" ? (
    <div className="qty qty--sm" role="group" aria-label={"Quantity for " + item.title}>
      <button type="button" className="qty__btn" disabled={item.qty <= 1} aria-label="Decrease quantity" onClick={() => Cart.setQty(item.key, item.qty - 1)}><Icon name="remove" /></button>
      <input className="qty__input" type="number" inputMode="numeric" min="1" max="10" defaultValue={item.qty} key={item.qty} aria-label="Quantity" onBlur={(e) => Cart.setQty(item.key, e.target.value)} onChange={(e) => { /* committed on blur/Enter */ }} onKeyDown={(e) => { if (e.key === "Enter") Cart.setQty(item.key, e.target.value); }} />
      <button type="button" className="qty__btn" disabled={item.qty >= 10} aria-label="Increase quantity" onClick={() => Cart.setQty(item.key, item.qty + 1)}><Icon name="add" /></button>
    </div>
  ) : <span className="badge badge--surface"><Icon name="key" className="icon--sm" />Digital Access {SITE.examYear}</span>;

  return (
    <li className="cart-item">
      <Link className="cart-item__media" to={item.url} tabIndex={-1} aria-hidden="true">
        <img src={item.image} alt="" width="320" height="200" loading="lazy" />
        <span className="badge badge--light cart-item__type"><Icon name={item.type === "course" ? "smart_display" : "menu_book"} />{item.type === "course" ? "Online Course" : "Printed Book"}</span>
      </Link>
      <div className="cart-item__body">
        <div className="cart-item__head">
          <div>
            <p className="cart-item__meta">{meta}</p>
            <h3 className="cart-item__title"><Link to={item.url}>{item.title}</Link></h3>
            <p className="cart-item__by"><Icon name="person" className="icon--sm" />{item.subtitle}</p>
          </div>
          <div className="cart-item__price">
            <Price price={item.price * item.qty} oldPrice={item.oldPrice ? item.oldPrice * item.qty : 0} />
            {discount ? <span className="badge badge--secondary">{discount}% Off</span> : null}
            {item.qty > 1 ? <span className="cart-item__each">{formatPrice(item.price)} each</span> : null}
          </div>
        </div>
        <p className="cart-item__info">{info}</p>
        <div className="cart-item__actions">
          {qtyControl}
          <button type="button" className="cart-item__remove" onClick={() => Cart.remove(item.key)}><Icon name="delete" className="icon--sm" />Remove<span className="visually-hidden"> {item.title}</span></button>
          {note}
        </div>
      </div>
    </li>
  );
}

function Coupon() {
  const discount = Cart.discount();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  if (discount > 0) {
    return (
      <div className="panel coupon">
        <h2 className="panel__title">Scholarship &amp; Voucher Code</h2>
        <p className="coupon__applied"><Icon name="check_circle" className="icon--sm" />
          <span>Coupon <strong>{SITE.coupon.code}</strong> applied: −{formatPrice(discount)}</span>
          <button type="button" className="link-arrow" onClick={() => Cart.removeCoupon()}>Remove</button></p>
      </div>
    );
  }
  async function submit(e) {
    e.preventDefault();
    const input = e.currentTarget.querySelector("#coupon-code");
    if (!value.trim()) { setError("Please enter a voucher code."); input.focus(); return; }
    setBusy(true);
    const accepted = await Cart.applyCoupon(value);
    setBusy(false);
    if (!accepted) { setError("“" + value.trim() + "” isn’t a valid code. Try " + SITE.coupon.code + "."); input.focus(); }
    else setError("");
  }
  return (
    <form className="panel coupon" onSubmit={submit} noValidate>
      <h2 className="panel__title">Scholarship &amp; Voucher Code</h2>
      <label className="field__hint" htmlFor="coupon-code">Enter your school or scholarship voucher. Demo code: <strong>{SITE.coupon.code}</strong></label>
      <div className="coupon__row">
        <div className="input-icon"><span className="icon" aria-hidden="true">confirmation_number</span>
          <input className="input" id="coupon-code" name="coupon" autoComplete="off" placeholder={"e.g. " + SITE.coupon.code} aria-describedby="coupon-error" aria-invalid={error ? "true" : undefined} value={value} onChange={(e) => setValue(e.target.value)} /></div>
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? "Applying…" : "Apply"}</button>
      </div>
      <p className="field__error" id="coupon-error" role="alert" hidden={!error}>{error}</p>
    </form>
  );
}

function Summary({ items }) {
  const count = Cart.count();
  const discount = Cart.discount();
  const delivery = Cart.delivery();
  const savings = items.reduce((s, i) => s + (i.oldPrice > i.price ? (i.oldPrice - i.price) * i.qty : 0), 0);
  return (
    <>
      <div className="panel summary">
        <div className="summary__head"><h2 className="panel__title">Order Summary</h2><span className="badge badge--surface">Egyptian Pounds</span></div>
        <dl className="summary__rows">
          <div><dt>Subtotal ({count}{count === 1 ? " item" : " items"})</dt><dd>{formatPrice(Cart.subtotal())}</dd></div>
          {discount ? <div className="summary__minus"><dt>Coupon ({SITE.coupon.code})</dt><dd>−{formatPrice(discount)}</dd></div> : null}
          <div><dt>Printed book delivery</dt><dd>{delivery ? formatPrice(delivery) : "Not needed"}</dd></div>
        </dl>
        <div className="summary__total">
          <span>Total Due<small>Includes VAT. Digital courses unlock instantly.</small></span>
          <strong>{formatNumber(Cart.total())} <small>EGP</small></strong>
        </div>
        {savings ? <p className="summary__savings"><Icon name="savings" className="icon--sm" />You save {formatPrice(savings + discount)} compared with list prices.</p> : null}
        <Link className="btn btn--primary btn--block" to="/checkout"><Icon name="lock" />Proceed to Checkout</Link>
        <Link className="btn btn--secondary btn--block" to="/courses"><Icon name="arrow_back" />Continue Browsing Courses</Link>
        <div className="summary__gateways"><p>Accepted payment methods</p>
          <ul className="tag-list" role="list">
            <li className="tag"><Icon name="storefront" className="icon--sm" />Fawry</li>
            <li className="tag"><Icon name="smartphone" className="icon--sm" />Mobile Wallets</li>
            <li className="tag"><Icon name="credit_card" className="icon--sm" />Meeza / Visa / MC</li>
            <li className="tag"><Icon name="payments" className="icon--sm" />Cash on Delivery</li>
          </ul>
        </div>
      </div>
      <div className="panel"><ul className="check-list check-list--lg" role="list">
        <li><Icon name="verified" className="icon--sm" /><span><strong>Ministry syllabus aligned</strong> — updated for the new Thanawya exam format.</span></li>
        <li><Icon name="bolt" className="icon--sm" /><span><strong>Instant activation</strong> — lessons and PDFs appear in your portal right after payment.</span></li>
        <li><Icon name="support_agent" className="icon--sm" /><span><strong>Teaching assistant support</strong> — weekly Q&amp;A with your teacher&rsquo;s team.</span></li>
      </ul></div>
    </>
  );
}

function Suggestions({ items }) {
  const inCart = items.map((i) => i.key);
  const grades = items.map((i) => (i.type === "course" ? getCourse(i.id) : getBook(i.id)).grade);
  const candidates = COURSES.map((c) => ({ type: "course", data: c })).concat(BOOKS.map((b) => ({ type: "book", data: b })))
    .filter((e) => inCart.indexOf(Cart.makeKey(e.type, e.data.id)) === -1)
    .sort((a, b) => {
      const score = (e) => (grades.indexOf(e.data.grade) !== -1 ? 2 : 0) + (e.data.featured ? 1 : 0);
      return score(b) - score(a);
    });
  const picks = [];
  ["course", "book", "course"].forEach((type) => {
    const next = candidates.find((e) => e.type === type && picks.indexOf(e) === -1);
    if (next) picks.push(next);
  });
  return (
    <section className="section section--tinted" aria-labelledby="suggest-title">
      <div className="container">
        <div className="section-header">
          <div className="section-header__text">
            <span className="eyebrow">{items.length ? "Recommended Companion Studies" : "Recommended Starting Points"}</span>
            <h2 id="suggest-title">{items.length ? "Frequently Added Together" : "Start Building Your Study Plan"}</h2>
          </div>
          <p className="section-header__desc">{items.length ? "Students with the same grade and subjects usually add these to their semester plan." : "Popular courses and books chosen by thousands of Thanawya students."}</p>
        </div>
        <div className="card-grid suggest-grid">
          {picks.slice(0, 3).map((entry) => {
            const item = entry.data;
            const isCourse = entry.type === "course";
            const url = buildUrl(isCourse ? "/course" : "/book", { id: item.id });
            const teacher = getTeacher(item.teacherId);
            return (
              <article className="suggest-card" key={entry.type + item.id}>
                <Link className="suggest-card__media" to={url} tabIndex={-1} aria-hidden="true"><img src={item.image} alt="" width="160" height="160" loading="lazy" /></Link>
                <div className="suggest-card__body">
                  <p className="cart-item__meta">{GRADES[item.grade].shortLabel} • {SUBJECTS[item.subject].shortLabel} • {isCourse ? "Course" : "Book"}</p>
                  <h3 className="suggest-card__title"><Link to={url}>{item.title}</Link></h3>
                  <p className="suggest-card__by">{teacher.name}</p>
                  <div className="suggest-card__foot"><Price price={item.price} oldPrice={item.oldPrice} />
                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => Cart.add({ type: entry.type, id: item.id })}><Icon name="add_shopping_cart" />Add<span className="visually-hidden"> {item.title} to cart</span></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function CartPage() {
  Cart.useCart();
  const items = Cart.items();
  const count = Cart.count();
  const empty = items.length === 0;
  useEffect(() => { document.title = (items.length ? "Your Cart (" + count + ")" : "Your Cart") + " | BacZone"; });
  useEffect(() => {
    document.body.classList.toggle("has-sticky-cta", !empty);
    return () => document.body.classList.remove("has-sticky-cta");
  }, [empty]);

  if (!Cart.isReady()) return <main id="main" />;

  return (
    <main id="main">
      <section className="page-top">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><span aria-current="page">Your Cart</span></li>
          </ol></nav>
          <div className="cart-head">
            <div>
              <p className="tag-list">
                <span className="badge badge--surface">Learning Cart</span>
                <span className="badge badge--secondary">{count}{count === 1 ? " Item" : " Items"}</span>
              </p>
              <h1 className="cart-head__title">{empty ? "Your Academic Cart is Empty" : "Academic Cart & Course Enrollments"}</h1>
            </div>
            <p className="badge badge--light cart-head__note"><Icon name="verified_user" />Ministry Syllabus Aligned {SITE.academicYear}</p>
          </div>
        </div>
      </section>

      {!empty ? (
        <>
          <section className="section section--tight-top"><div className="container detail-layout cart-layout">
            <div className="cart-main">
              <h2 className="visually-hidden">Items in your cart</h2>
              <ul className="cart-items" role="list">{items.map((i) => <CartItem key={i.key} item={i} />)}</ul>
              <div className="help-strip cart-pack">
                <div className="help-strip__text"><span className="help-strip__icon"><Icon name="library_add" /></span>
                  <div><p className="help-strip__title">Need to complete your semester pack?</p><p>Browse courses and printed books for every subject in your grade.</p></div></div>
                <div className="help-strip__actions"><Link className="btn btn--outline btn--sm" to="/courses">Explore Subjects</Link></div>
              </div>
              <Coupon />
            </div>
            <aside className="detail-layout__aside" aria-label="Order summary"><Summary items={items} /></aside>
          </div></section>
          <div className="sticky-cta" role="region" aria-label="Checkout">
            <span className="sticky-cta__price"><small>Total due</small><span className="price"><span className="price__current">{formatNumber(Cart.total())}</span><span className="price__currency">EGP</span></span></span>
            <Link className="btn btn--primary" to="/checkout"><Icon name="lock" />Checkout</Link>
          </div>
        </>
      ) : (
        <section className="section section--tight-top"><div className="container">
          <div className="panel cart-empty">
            <span className="cart-empty__icon"><Icon name="shopping_bag" /></span>
            <h2 className="cart-empty__title">Nothing in your cart yet</h2>
            <p>You haven&rsquo;t added any Thanawya courses or printed revision books. Explore courses or browse master teachers to start your semester plan.</p>
            <div className="cart-empty__actions">
              <Link className="btn btn--primary" to="/courses"><Icon name="explore" />Explore Courses</Link>
              <Link className="btn btn--secondary" to="/books"><Icon name="auto_stories" />Browse Educational Books</Link>
            </div>
            <ul className="cart-empty__perks" role="list">
              <li><Icon name="check_circle" className="icon--sm" />Ministry syllabus aligned</li>
              <li><Icon name="play_circle" className="icon--sm" />Free sample lessons</li>
              <li><Icon name="bolt" className="icon--sm" />Instant course activation</li>
            </ul>
          </div>
        </div></section>
      )}
      <Suggestions items={items} />
    </main>
  );
}
