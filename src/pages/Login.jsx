import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { SITE, GRADES, SUBJECTS, TESTIMONIALS } from "../data.js";
import { formatNumber, isEgyptianMobile, isEmail, storage } from "../lib/utils.js";
import { useFormValidator } from "../lib/useFormValidator.js";
import { FieldError } from "../components/Field.jsx";
import { Icon, Modal, Tabs } from "../components/ui.jsx";
import { hasBackend } from "../lib/supabase.js";
import { signUpTeacher, signInTeacher, signOutBackend } from "../lib/backend.js";

const USER_KEY = "baczone-user";

function nameFromEmail(email) {
  return email.split("@")[0].split(/[._-]+/).filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(" ") || "Student";
}

function PasswordToggle({ target }) {
  const [show, setShow] = useState(false);
  return (
    <button type="button" className="password__toggle" aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}
      onClick={() => { const input = document.getElementById(target); input.type = show ? "password" : "text"; setShow(!show); }}>
      <span className="icon" aria-hidden="true">{show ? "visibility_off" : "visibility"}</span>
    </button>
  );
}

function AuthBrand() {
  const quote = TESTIMONIALS[TESTIMONIALS.length - 1];
  return (
    <div className="auth-brand">
      <span className="badge badge--light"><span className="auth-brand__dot" aria-hidden="true"></span> Egyptian Curriculum Aligned</span>
      <h1>A serene harbour for your <em>Thanawya Amma</em> journey.</h1>
      <p className="auth-brand__lead">Join over <span>{formatNumber(SITE.stats.students)}</span> students preparing with Egypt’s most respected secondary teachers from Cairo, Giza and Alexandria.</p>
      <figure className="auth-brand__photo">
        <img src="/image/about-hero-1.jpg" alt="A secondary student writing notes at her desk" width="512" height="279" fetchPriority="high" />
        <figcaption><strong>Calm, focused study</strong> Structured lessons, printable notes and no distractions.</figcaption>
      </figure>
      <dl className="auth-brand__stats">
        <div><dd>{SITE.stats.successRate + "%"}</dd><dt>Pass Rate</dt></div>
        <div><dd>{SITE.stats.teachers + "+"}</dd><dt>Senior Teachers</dt></div>
        <div><dd>{formatNumber(SITE.stats.students) + "+"}</dd><dt>Active Students</dt></div>
      </dl>
      <figure className="auth-brand__quote">
        <blockquote><p>&ldquo;{quote.text}&rdquo;</p></blockquote>
        <figcaption><span className="auth-brand__initial" aria-hidden="true">{quote.name.charAt(0)}</span>
          <span><strong>{quote.name}</strong>{quote.city} • {quote.score}%</span></figcaption>
      </figure>
      <p className="auth-brand__foot">
        <span><span className="icon icon--sm" aria-hidden="true">verified</span> Ministry Curriculum <span>{SITE.academicYear}</span></span>
        <span><span className="icon icon--sm" aria-hidden="true">shield_lock</span> Anti-Piracy Protected</span>
      </p>
    </div>
  );
}

function AuthForms() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState("student");
  const [tab, setTab] = useState(params.get("tab") === "register" ? "register" : "signin");
  const [modal, setModal] = useState(null);
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);
  const isTeacher = role === "teacher";
  useEffect(() => { document.title = (tab === "register" ? "Create Account" : "Sign In") + " | BacZone"; }, [tab]);

  function signIn(data) { storage.set(USER_KEY, data); navigate(data.role === "teacher" ? "/portal" : "/login?welcome=1"); }
  const useServer = () => isTeacher && hasBackend;
  async function run(job) {
    setAuthError(""); setBusy(true);
    try { signIn(await job()); } catch (e) { setAuthError(e && e.message ? e.message : "Something went wrong. Try again."); } finally { setBusy(false); }
  }

  const signin = useFormValidator({
    formId: "signin-form",
    rules: {
      "signin-email": (v) => (isEmail(v) ? "" : "Enter the email you registered with, e.g. name@example.com."),
      "signin-password": (v) => (v.length >= 6 ? "" : "Your password is at least 6 characters."),
    },
    onValid: () => {
      const email = document.getElementById("signin-email").value.trim();
      if (useServer()) return run(() => signInTeacher(email, document.getElementById("signin-password").value));
      signIn({ name: nameFromEmail(email), email, role });
    },
  });
  const register = useFormValidator({
    formId: "register-form",
    rules: {
      "reg-name": (v) => (v.trim().length >= 3 && /\s/.test(v.trim()) ? "" : "Enter your first and last name."),
      "reg-email": (v) => (isEmail(v) ? "" : "Enter a valid email address, e.g. name@example.com."),
      "reg-phone": (v) => (isEgyptianMobile(v) ? "" : "Enter an Egyptian mobile number: 11 digits starting with 010, 011, 012 or 015."),
      "reg-grade": (v) => (v ? "" : "Choose your grade."),
      "reg-subject": (v) => (v ? "" : "Choose the subject you teach."),
      "reg-tgrade": (v) => (v ? "" : "Choose the grade you teach."),
      "reg-age": (v) => (Number(v) >= 18 && Number(v) <= 80 ? "" : "Enter your age (18 or older)."),
      "reg-idcard": (v, el) => (el.files && el.files.length ? "" : "Add a photo of your ID card."),
      "reg-password": (v) => (v.length >= 8 && /[a-z]/i.test(v) && /\d/.test(v) ? "" : "Use at least 8 characters with a letter and a number."),
      "reg-confirm": (v) => (v && v === document.getElementById("reg-password").value ? "" : "Passwords don’t match."),
      "reg-terms": (c) => (c ? "" : "Please accept the terms to create an account."),
    },
    onValid: () => {
      if (useServer()) {
        const g = (id) => document.getElementById(id);
        return run(() => signUpTeacher({
          email: g("reg-email").value.trim(), password: g("reg-password").value, name: g("reg-name").value.trim(),
          age: Number(g("reg-age").value), phone: g("reg-phone").value.trim(), grade: g("reg-tgrade").value,
          subject: g("reg-subject").value, idFile: g("reg-idcard").files[0],
        }));
      }
      signIn({
      name: document.getElementById("reg-name").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      role,
      grade: role === "student" ? document.getElementById("reg-grade").value : null,
      subject: role === "teacher" ? document.getElementById("reg-subject").value : null,
    });
    },
  });

  const tabs = [
    { id: "signin", label: "Sign In" },
    { id: "register", label: <>Create <span>{isTeacher ? "Teacher" : "Student"}</span> Account</> },
  ];

  return (
    <div data-auth-forms>
      <div className="auth-card__head">
        <div>
          <span className="eyebrow">Choose Your Workspace</span>
          <h2 className="auth-card__title">{isTeacher ? "Teacher Workspace" : "Student Academic Workspace"}</h2>
        </div>
        <div className="role-toggle" role="group" aria-label="I am a">
          <button type="button" className="role-toggle__btn" aria-pressed={role === "student"} onClick={() => setRole("student")}><span className="icon icon--sm" aria-hidden="true">school</span> Student</button>
          <button type="button" className="role-toggle__btn" aria-pressed={role === "teacher"} onClick={() => setRole("teacher")}><span className="icon icon--sm" aria-hidden="true">co_present</span> Teacher</button>
        </div>
      </div>

      <AuthTabs tab={tab} setTab={setTab} tabs={tabs} />

      <div className="sso">
        <button type="button" className="btn btn--secondary" onClick={() => setModal({ sso: "Google" })}><span className="icon icon--sm" aria-hidden="true">account_circle</span> Google Account</button>
        <button type="button" className="btn btn--secondary" onClick={() => setModal({ sso: "MOE Unified School ID" })}><span className="icon icon--sm" aria-hidden="true">account_balance</span> MOE School ID</button>
      </div>
      <p className="divider-text"><span>or continue with email</span></p>

      <div role="tabpanel" id="panel-signin" aria-labelledby="tab-signin" hidden={tab !== "signin"}>
        <form className="auth-form" id="signin-form" noValidate onSubmit={signin.onSubmit}>
          <div className="field">
            <label className="field__label" htmlFor="signin-email">Email</label>
            <div className="input-icon">
              <span className="icon" aria-hidden="true">mail</span>
              <input className="input" id="signin-email" type="email" autoComplete="email" placeholder="student.name@example.com" aria-describedby="signin-email-error" />
            </div>
            <FieldError id="signin-email" errors={signin.errors} />
          </div>
          <div className="field">
            <div className="field__row">
              <label className="field__label" htmlFor="signin-password">Password</label>
              <button type="button" className="text-button" onClick={() => setModal({ forgot: true })}>Forgot password?</button>
            </div>
            <div className="input-icon password">
              <span className="icon" aria-hidden="true">key</span>
              <input className="input" id="signin-password" type="password" autoComplete="current-password" placeholder="Your password" aria-describedby="signin-password-error" />
              <PasswordToggle target="signin-password" />
            </div>
            <FieldError id="signin-password" errors={signin.errors} />
          </div>
          <label className="remember"><input type="checkbox" id="remember" defaultChecked />Keep me signed in on this device</label>
          <button type="submit" className="btn btn--primary btn--block btn--lg"><span className="icon" aria-hidden="true">lock_open</span> <span>{isTeacher ? "Enter Teacher Workspace" : "Enter Student Workspace"}</span></button>
        </form>
      </div>

      <div role="tabpanel" id="panel-register" aria-labelledby="tab-register" hidden={tab !== "register"}>
        <form className="auth-form" id="register-form" noValidate onSubmit={register.onSubmit}>
          <div className="auth-form__grid">
            <div className="field field--wide">
              <label className="field__label" htmlFor="reg-name">Full name</label>
              <div className="input-icon"><span className="icon" aria-hidden="true">person</span>
                <input className="input" id="reg-name" autoComplete="name" placeholder="e.g. Karim Ahmed Mansour" aria-describedby="reg-name-error" /></div>
              <FieldError id="reg-name" errors={register.errors} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="reg-email">Email</label>
              <div className="input-icon"><span className="icon" aria-hidden="true">mail</span>
                <input className="input" id="reg-email" type="email" autoComplete="email" placeholder="name@example.com" aria-describedby="reg-email-error" /></div>
              <FieldError id="reg-email" errors={register.errors} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="reg-phone">Mobile number</label>
              <div className="input-icon"><span className="icon" aria-hidden="true">smartphone</span>
                <input className="input" id="reg-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01X XXXX XXXX" aria-describedby="reg-phone-error" /></div>
              <FieldError id="reg-phone" errors={register.errors} />
            </div>
            <div className="field field--wide" hidden={role !== "student"}>
              <label className="field__label" htmlFor="reg-grade">Your grade</label>
              <select className="select" id="reg-grade" aria-describedby="reg-grade-error" defaultValue="">
                <option value="">Select your grade</option>
                {Object.keys(GRADES).map((k) => <option key={k} value={k}>{GRADES[k].label}</option>)}
              </select>
              <FieldError id="reg-grade" errors={register.errors} />
            </div>
            <div className="field" hidden={role !== "teacher"}>
              <label className="field__label" htmlFor="reg-age">Age</label>
              <div className="input-icon"><span className="icon" aria-hidden="true">cake</span>
                <input className="input" id="reg-age" type="number" min="18" max="80" inputMode="numeric" placeholder="e.g. 32" aria-describedby="reg-age-error" /></div>
              <FieldError id="reg-age" errors={register.errors} />
            </div>
            <div className="field" hidden={role !== "teacher"}>
              <label className="field__label" htmlFor="reg-tgrade">Grade you teach</label>
              <select className="select" id="reg-tgrade" aria-describedby="reg-tgrade-error" defaultValue="">
                <option value="">Select the grade</option>
                {Object.keys(GRADES).map((k) => <option key={k} value={k}>{GRADES[k].label}</option>)}
              </select>
              <FieldError id="reg-tgrade" errors={register.errors} />
            </div>
            <div className="field field--wide" hidden={role !== "teacher"}>
              <label className="field__label" htmlFor="reg-idcard">ID card photo</label>
              <input className="input" id="reg-idcard" type="file" accept="image/*" aria-describedby="reg-idcard-error" />
              <p className="field__hint">Used only to verify you are a teacher. Only you and the BacZone team can see it.</p>
              <FieldError id="reg-idcard" errors={register.errors} />
            </div>
            <div className="field field--wide" hidden={role !== "teacher"}>
              <label className="field__label" htmlFor="reg-subject">Subject you teach</label>
              <select className="select" id="reg-subject" aria-describedby="reg-subject-error" defaultValue="">
                <option value="">Select your subject</option>
                {Object.keys(SUBJECTS).map((k) => <option key={k} value={k}>{SUBJECTS[k].label}</option>)}
              </select>
              <FieldError id="reg-subject" errors={register.errors} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="reg-password">Password</label>
              <div className="input-icon password"><span className="icon" aria-hidden="true">key</span>
                <input className="input" id="reg-password" type="password" autoComplete="new-password" placeholder="At least 8 characters" aria-describedby="reg-password-hint reg-password-error" />
                <PasswordToggle target="reg-password" /></div>
              <p className="field__hint" id="reg-password-hint">8+ characters with a letter and a number.</p>
              <FieldError id="reg-password" errors={register.errors} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="reg-confirm">Confirm password</label>
              <div className="input-icon"><span className="icon" aria-hidden="true">key</span>
                <input className="input" id="reg-confirm" type="password" autoComplete="new-password" placeholder="Repeat password" aria-describedby="reg-confirm-error" /></div>
              <FieldError id="reg-confirm" errors={register.errors} />
            </div>
          </div>
          <label className="remember"><input type="checkbox" id="reg-terms" aria-describedby="reg-terms-error" />I agree to the BacZone terms and academic integrity policy.</label>
          <FieldError id="reg-terms" errors={register.errors} />
          <button type="submit" className="btn btn--primary btn--block btn--lg"><span className="icon" aria-hidden="true">person_add</span> Create Account</button>
        </form>
      </div>

      {authError ? <p className="field__error" role="alert">{authError}</p> : null}
      {busy ? <p className="field__hint" role="status">Please wait…</p> : null}
      <p className="notice auth-demo" hidden={hasBackend && isTeacher}><span className="icon" aria-hidden="true">info</span><span><strong>Demonstration mode:</strong> there is no server yet. Signing in only saves your name in this browser so the header can greet you. Passwords are never stored.</span></p>
      <p className="auth-help">Need help signing in? <a href={SITE.contact.phoneHref}>Call <span>{SITE.contact.phone}</span></a></p>

      {modal && modal.sso ? (
        <Modal eyebrow="Demonstration Mode" title={modal.sso + " sign-in"} onClose={() => { setModal(null); setTimeout(() => document.getElementById("signin-email")?.focus(), 0); }}
          actions={<button type="button" className="btn btn--primary" onClick={() => { setModal(null); setTimeout(() => document.getElementById("signin-email")?.focus(), 0); }}>Use Email Instead</button>}>
          <p>Single sign-on with {modal.sso} will be available when BacZone connects to a real login server. For now, use your email below.</p>
        </Modal>
      ) : null}
      {modal && modal.forgot ? (
        <Modal eyebrow="Demonstration Mode" title="Reset your password" onClose={() => setModal(null)}
          actions={<button type="button" className="btn btn--primary" onClick={() => setModal(null)}>Got It</button>}>
          <p>On the live platform we would email you a secure reset link. In this demo there are no stored passwords, so you can simply sign in with any password of 6+ characters.</p>
          <p>Still stuck? Call <a className="text-link" href={SITE.contact.phoneHref}>{SITE.contact.phone}</a>.</p>
        </Modal>
      ) : null}
    </div>
  );
}

function AuthTabs({ tab, setTab, tabs }) {
  const refs = useRef([]);
  function onKeyDown(e, i) {
    let n = null;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    if (n !== null) { e.preventDefault(); setTab(tabs[n].id); refs.current[n].focus(); }
  }
  return (
    <div className="auth-tabs" role="tablist" aria-label="Sign in or create an account">
      {tabs.map((t, i) => (
        <button key={t.id} type="button" className="auth-tabs__tab" role="tab" id={"tab-" + t.id} aria-controls={"panel-" + t.id}
          aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} ref={(el) => (refs.current[i] = el)}
          onClick={() => setTab(t.id)} onKeyDown={(e) => onKeyDown(e, i)}>{t.label}</button>
      ))}
    </div>
  );
}

function SignedIn({ user }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useEffect(() => { document.title = "Your Account | BacZone"; }, []);
  return (
    <div className="signed-in">
      <span className="signed-in__avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
      <p className="notice" hidden={params.get("welcome") !== "1"}><span className="icon" aria-hidden="true">celebration</span><span><strong>Welcome!</strong> You’re signed in. This is demonstration mode, so no account was created on a server.</span></p>
      <h2 className="signed-in__title">You’re signed in as <span>{user.name}</span></h2>
      <p className="signed-in__meta">{(user.role === "teacher" ? "Teacher workspace" : "Student workspace") + (user.email ? " • " + user.email : "")}</p>
      <div className="signed-in__actions">
        {user.role === "teacher" ? <Link className="btn btn--primary" to="/portal"><span className="icon" aria-hidden="true">dashboard</span> Teacher Portal</Link> : null}
        <Link className="btn btn--primary" to="/courses"><span className="icon" aria-hidden="true">school</span> Browse Courses</Link>
        <Link className="btn btn--secondary" to="/cart"><span className="icon" aria-hidden="true">shopping_bag</span> View Cart</Link>
        <button type="button" className="btn btn--outline" onClick={() => { signOutBackend(); storage.remove(USER_KEY); navigate("/login"); }}><span className="icon" aria-hidden="true">logout</span> Sign Out</button>
      </div>
    </div>
  );
}

export default function Login() {
  useSearchParams(); // re-render when ?welcome=1 changes after sign in/out
  useLocation();
  const user = storage.get(USER_KEY, null);
  const signedIn = !!(user && user.name);
  return (
    <main id="main">
      <section className="page-top">
        <div className="container auth-top">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><span aria-current="page">Login &amp; Register</span></li>
          </ol></nav>
          <p className="auth-top__badges">
            <span><span className="icon icon--sm" aria-hidden="true">shield</span> Secure Portal</span>
            <span><span className="icon icon--sm" aria-hidden="true">lock</span> Encrypted Connection</span>
          </p>
        </div>
      </section>
      <section className="section section--tight-top">
        <div className="container auth">
          <AuthBrand />
          <div className="panel auth-card">
            {signedIn ? <SignedIn user={user} /> : <AuthForms />}
          </div>
        </div>
      </section>
    </main>
  );
}
