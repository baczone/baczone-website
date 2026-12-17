import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GRADES, SUBJECTS, SITE } from "../data.js";
import { buildUrl, storage, validGrade, validSubject } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";
import { Icon, Modal } from "./ui.jsx";

const SECTION_BY_PAGE = {
  "/": "home", "/about": "about", "/courses": "courses", "/course": "courses", "/teachers": "teachers",
  "/teacher": "teachers", "/books": "books", "/book": "books", "/cart": "cart", "/checkout": "cart", "/login": "login",
};

function MegaColumn({ gradeKey, page, currentGrade, currentSubject }) {
  const grade = GRADES[gradeKey];
  return (
    <div className={"mega-menu__column" + (gradeKey === "third" ? " mega-menu__column--highlight" : "")}>
      <p className="mega-menu__title"><Icon name={grade.icon} className="icon--sm" />{grade.shortLabel}</p>
      <ul className="mega-menu__list" role="list">
        {Object.keys(SUBJECTS).map((s) => {
          const isCurrent = page === "/courses" && currentGrade === gradeKey && currentSubject === s;
          return (
            <li key={s}>
              <Link className="mega-menu__link" to={buildUrl("/courses", { grade: gradeKey, category: s })} aria-current={isCurrent ? "page" : undefined}>{SUBJECTS[s].label}</Link>
            </li>
          );
        })}
      </ul>
      <Link className="mega-menu__all" to={buildUrl("/courses", { grade: gradeKey })}>All {grade.shortLabel} subjects</Link>
    </div>
  );
}

function Header({ page, search }) {
  const params = new URLSearchParams(search);
  const currentGrade = validGrade(params.get("grade"));
  const currentSubject = validSubject(params.get("category"));
  const booksUrl = buildUrl("/books", { grade: currentGrade, category: currentSubject });
  const active = SECTION_BY_PAGE[page] || "";
  const cur = (s) => (active === s ? "page" : undefined);
  const user = storage.get("baczone-user", null);
  const firstName = user && user.name ? String(user.name).trim().split(/\s+/)[0] : "";
  Cart.useCart();
  const count = Cart.count();

  const [megaOpen, setMegaOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const hoverTimer = useRef(null);
  const megaItem = useRef(null);
  const megaToggle = useRef(null);
  const menuToggle = useRef(null);
  const mobileMenu = useRef(null);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  useEffect(() => {
    const onDoc = (e) => { if (megaItem.current && !megaItem.current.contains(e.target)) setMegaOpen(false); };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  function openMobile() {
    setMenuMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      setMenuOpen(true);
      const closeBtn = mobileMenu.current && mobileMenu.current.querySelector(".mobile-menu__head [data-close-menu]");
      if (closeBtn) closeBtn.focus();
    }));
    document.documentElement.classList.add("is-scroll-locked");
  }
  function closeMobile(returnFocus) {
    if (!menuMounted) return;
    setMenuOpen(false);
    document.documentElement.classList.remove("is-scroll-locked");
    setTimeout(() => setMenuMounted(false), 250);
    if (returnFocus !== false && menuToggle.current) menuToggle.current.focus();
  }
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1025px)");
    const h = (e) => { if (e.matches) closeMobile(false); };
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  });
  // close menus on navigation
  useEffect(() => { setMegaOpen(false); }, [page, search]);

  function onMobileKeyDown(e) {
    if (e.key === "Escape") { closeMobile(); return; }
    if (e.key === "Tab") {
      const items = Array.from(mobileMenu.current.querySelectorAll("a[href], button:not([disabled])")).filter((el) => el.offsetParent !== null);
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  function onMobileClick(e) {
    if (e.target.closest("[data-close-menu]")) { closeMobile(); return; }
    if (e.target.closest("a[href]")) closeMobile(false);
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link className="logo" to="/" aria-label="BacZone home"><Icon name="menu_book" className="logo__icon" /><span className="logo__text">BacZone</span></Link>
          <nav className="main-nav" aria-label="Main">
            <ul className="main-nav__list" role="list">
              <li><Link className="main-nav__link" to="/" aria-current={cur("home")}>Home</Link></li>
              <li
                className="main-nav__item main-nav__item--menu"
                ref={megaItem}
                onMouseEnter={() => { if (canHover) { clearTimeout(hoverTimer.current); setMegaOpen(true); } }}
                onMouseLeave={() => { if (canHover) hoverTimer.current = setTimeout(() => setMegaOpen(false), 150); }}
                onBlur={(e) => { if (!megaItem.current.contains(e.relatedTarget)) setMegaOpen(false); }}
                onKeyDown={(e) => { if (e.key === "Escape" && megaOpen) { setMegaOpen(false); megaToggle.current.focus(); } }}
              >
                <button
                  type="button" ref={megaToggle}
                  className={"main-nav__link main-nav__toggle" + (active === "courses" ? " is-current" : "")}
                  aria-expanded={megaOpen} aria-controls="mega-menu"
                  onClick={(e) => { if (canHover && e.detail > 0) { setMegaOpen(true); return; } setMegaOpen(!megaOpen); }}
                >Courses<Icon name="expand_more" className="main-nav__chevron" /></button>
                <div className="mega-menu" id="mega-menu" hidden={!megaOpen}>
                  <div className="mega-menu__grid">
                    {Object.keys(GRADES).map((g) => <MegaColumn key={g} gradeKey={g} page={page} currentGrade={currentGrade} currentSubject={currentSubject} />)}
                  </div>
                  <div className="mega-menu__footer">
                    <Link className="link-arrow" to="/teachers">Browse all teachers<Icon name="arrow_forward" /></Link>
                    <Link className="link-arrow" to="/books">Educational books<Icon name="arrow_forward" /></Link>
                  </div>
                </div>
              </li>
              <li><Link className="main-nav__link" to="/about" aria-current={cur("about")}>About Us</Link></li>
              <li><Link className="main-nav__link" to="/teachers" aria-current={cur("teachers")}>Teachers</Link></li>
            </ul>
          </nav>
          <div className="site-header__actions">
            <Link className="icon-btn" to={booksUrl} aria-label="Educational books" aria-current={cur("books")}><Icon name="auto_stories" /></Link>
            <Link className="icon-btn icon-btn--cart" to="/cart" aria-label={count ? "Cart, " + count + (count === 1 ? " item" : " items") : "Cart, empty"} aria-current={cur("cart")}>
              <Icon name="shopping_bag" /><span className="cart-badge" hidden={count === 0}>{count > 99 ? "99+" : String(count)}</span>
            </Link>
            <span className="site-header__divider" aria-hidden="true"></span>
            {firstName ? (
              <Link className="account-chip" to="/login" aria-current={cur("login")} aria-label={"Your account: " + user.name}>
                <span className="account-chip__avatar" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>
                <span className="account-chip__name">{firstName}</span>
              </Link>
            ) : (
              <Link className="btn btn--secondary btn--sm site-header__login" to="/login" aria-current={cur("login")}>Login / Register</Link>
            )}
            <button type="button" ref={menuToggle} className="icon-btn menu-toggle" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label="Open menu" onClick={openMobile}><Icon name="menu" /></button>
          </div>
        </div>
      </header>

      <div className={"mobile-menu" + (menuOpen ? " is-open" : "")} id="mobile-menu" hidden={!menuMounted} ref={mobileMenu} onClick={onMobileClick} onKeyDown={onMobileKeyDown}>
        <div className="mobile-menu__backdrop" data-close-menu></div>
        <div className="mobile-menu__panel" role="dialog" aria-modal="true" aria-label="Site menu">
          <div className="mobile-menu__head">
            <Link className="logo" to="/"><Icon name="menu_book" className="logo__icon" /><span className="logo__text">BacZone</span></Link>
            <button type="button" className="icon-btn" data-close-menu aria-label="Close menu"><Icon name="close" /></button>
          </div>
          <nav aria-label="Mobile">
            <ul className="mobile-menu__list" role="list">
              <li><Link className="mobile-menu__link" to="/" aria-current={cur("home")}><Icon name="home" className="icon--sm" />Home</Link></li>
              <li className="mobile-menu__label">Courses by Grade</li>
              {Object.keys(GRADES).map((g) => {
                const grade = GRADES[g];
                const panelId = "mobile-grade-" + g;
                const open = !!openGroups[g];
                return (
                  <li className="mobile-menu__group" key={g}>
                    <button type="button" className="mobile-menu__link mobile-menu__accordion" aria-expanded={open} aria-controls={panelId} onClick={() => setOpenGroups({ ...openGroups, [g]: !open })}>
                      <span><Icon name={grade.icon} className="icon--sm" />{grade.label}</span><Icon name="expand_more" className="mobile-menu__chevron" />
                    </button>
                    <ul className="mobile-menu__sublist" id={panelId} role="list" hidden={!open}>
                      {Object.keys(SUBJECTS).map((s) => (
                        <li key={s}><Link className="mobile-menu__sublink" to={buildUrl("/courses", { grade: g, category: s })}>{SUBJECTS[s].label}</Link></li>
                      ))}
                    </ul>
                  </li>
                );
              })}
              <li><Link className="mobile-menu__link" to="/teachers" aria-current={cur("teachers")}><Icon name="groups" className="icon--sm" />Teachers</Link></li>
              <li><Link className="mobile-menu__link" to={booksUrl} aria-current={cur("books")}><Icon name="auto_stories" className="icon--sm" />Educational Books</Link></li>
              <li><Link className="mobile-menu__link" to="/about" aria-current={cur("about")}><Icon name="info" className="icon--sm" />About Us</Link></li>
              <li><Link className="mobile-menu__link" to="/cart" aria-current={cur("cart")}><Icon name="shopping_bag" className="icon--sm" />Cart <span className="cart-badge cart-badge--inline" hidden={count === 0}>{count > 99 ? "99+" : String(count)}</span></Link></li>
            </ul>
          </nav>
          <div className="mobile-menu__foot">
            {firstName
              ? <Link className="btn btn--secondary btn--block" to="/login"><Icon name="person" />My Account</Link>
              : <Link className="btn btn--primary btn--block" to="/login">Login / Register</Link>}
          </div>
        </div>
      </div>
    </>
  );
}

function Footer() {
  const contact = SITE.contact;
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Link className="logo" to="/"><Icon name="menu_book" className="logo__icon" /><span className="logo__text">BacZone</span></Link>
          <p className="site-footer__about">The premier educational ecosystem for Egyptian Thanawya Amma and secondary students. Empowering academic mastery through structured curricula and dedicated national educators.</p>
          <ul className="site-footer__social" role="list">
            <li><a className="social-btn" href={contact.telegram} target="_blank" rel="noopener" aria-label="BacZone on Telegram (opens in a new tab)"><Icon name="send" /></a></li>
            <li><a className="social-btn" href={contact.whatsapp} target="_blank" rel="noopener" aria-label="Chat with support on WhatsApp (opens in a new tab)"><Icon name="chat" /></a></li>
            <li><a className="social-btn" href={"mailto:" + contact.email} aria-label="Email support"><Icon name="mail" /></a></li>
          </ul>
        </div>
        <nav className="site-footer__col" aria-label="Quick navigation">
          <p className="site-footer__heading">Quick Navigation</p>
          <ul role="list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/courses">All Courses</Link></li>
            <li><Link to="/teachers">Faculty &amp; Instructors</Link></li>
            <li><Link to="/books">Textbooks &amp; Summaries</Link></li>
            <li><Link to="/about">About BacZone</Link></li>
          </ul>
        </nav>
        <nav className="site-footer__col" aria-label="Academic stages">
          <p className="site-footer__heading">Academic Stages</p>
          <ul role="list">
            {Object.keys(GRADES).map((g) => <li key={g}><Link to={buildUrl("/courses", { grade: g })}>{GRADES[g].shortLabel} Courses</Link></li>)}
            <li><Link to={buildUrl("/books", { grade: "third" })}>National Exam Bank</Link></li>
          </ul>
        </nav>
        <div className="site-footer__col">
          <p className="site-footer__heading">Direct Support</p>
          <ul className="site-footer__contact" role="list">
            <li><Icon name="location_on" className="icon--sm" /><span>{contact.address}</span></li>
            <li><Icon name="mail" className="icon--sm" /><a href={"mailto:" + contact.email}>{contact.email}</a></li>
            <li><Icon name="call" className="icon--sm" /><a href={contact.phoneHref}>{contact.phone}</a></li>
            <li><Icon name="chat" className="icon--sm" /><a href={contact.whatsapp} target="_blank" rel="noopener">WhatsApp Support</a></li>
          </ul>
        </div>
      </div>
      <div className="container site-footer__bottom">
        <p>&copy; {new Date().getFullYear()} BacZone Educational Platform. Ministry of Education aligned. All rights reserved.</p>
        <p>Academic year {SITE.academicYear}</p>
      </div>
    </footer>
  );
}

function ToastHost() {
  const t = Cart.useToast();
  return <div className="toast-region" aria-live="polite" role="status">{t ? <Toast key={t.id} toast={t} /> : null}</div>;
}

function Toast({ toast }) {
  const [leaving, setLeaving] = useState(false);
  const el = useRef(null);
  const timer = useRef(null);
  const remaining = useRef(5000);
  const startedAt = useRef(Date.now());
  function dismiss() {
    if (leaving) return;
    clearTimeout(timer.current);
    setLeaving(true);
    setTimeout(() => Cart.dismissToast(toast.id), 600);
  }
  function start() { startedAt.current = Date.now(); timer.current = setTimeout(dismiss, remaining.current); }
  function pause() { clearTimeout(timer.current); remaining.current -= Date.now() - startedAt.current; }
  useEffect(() => { start(); return () => clearTimeout(timer.current); /* eslint-disable-next-line */ }, []);
  return (
    <div
      className={"toast" + (leaving ? " toast--leaving" : "")} ref={el}
      onAnimationEnd={(e) => { if (leaving && e.target === el.current) Cart.dismissToast(toast.id); }}
      onMouseEnter={pause} onMouseLeave={start}
      onFocus={pause} onBlur={(e) => { if (!el.current.contains(e.relatedTarget)) start(); }}
    >
      <div className="toast__body">
        <span className="toast__icon"><Icon name={toast.icon || "check_circle"} /></span>
        <div className="toast__text">
          <p className="toast__eyebrow">{toast.eyebrow || "Cart Updated"} <span aria-hidden="true">•</span> <span className="toast__time">Just now</span></p>
          <p className="toast__message"><strong>{toast.title}</strong> {toast.message}</p>
        </div>
        <div className="toast__actions">
          {toast.undo ? <button type="button" className="toast__undo" onClick={() => { toast.undo(); dismiss(); }}>Undo</button> : null}
          <button type="button" className="toast__close" aria-label="Dismiss notification" onClick={dismiss}><Icon name="close" /></button>
        </div>
      </div>
      <div className="toast__progress" aria-hidden="true"><span></span></div>
    </div>
  );
}

function LoginPrompt() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [reason, setReason] = useState(null);
  useEffect(() => {
    if (!Cart.isLoggedIn() && pathname !== "/login" && !window.sessionStorage.getItem("baczone-login-prompted")) {
      window.sessionStorage.setItem("baczone-login-prompted", "1");
      setReason("open");
    }
    // eslint-disable-next-line
  }, []);
  useEffect(() => {
    const h = () => setReason("cart");
    window.addEventListener(Cart.LOGIN_EVENT, h);
    return () => window.removeEventListener(Cart.LOGIN_EVENT, h);
  }, []);
  if (!reason) return null;
  const close = () => setReason(null);
  return (
    <Modal eyebrow="Login required" title={reason === "cart" ? "You are not logged in" : "Please log in to continue"} onClose={close}
      actions={<>
        <button type="button" className="btn btn--outline" onClick={close}>{reason === "cart" ? "Not now" : "Just browse"}</button>
        <button type="button" className="btn btn--primary" onClick={() => { close(); navigate("/login"); }}>{reason === "cart" ? "Log in" : "Login / Register"}</button>
      </>}>
      <p>{reason === "cart" ? "You are not logged in. Please log in to add to your cart." : "Log in or create an account to add courses and books to your cart."}</p>
    </Modal>
  );
}

export default function Layout() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <LoginPrompt />
      <div id="site-header"><Header page={pathname} search={search} /></div>
      <Outlet />
      <div id="site-footer"><Footer /></div>
      <ToastHost />
    </>
  );
}
