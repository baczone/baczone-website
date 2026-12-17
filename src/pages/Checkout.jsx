import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { SITE, GRADES, GOVERNORATES } from "../data.js";
import { formatNumber, formatPrice, isEgyptianMobile, isEmail, storage } from "../lib/utils.js";
import * as Cart from "../lib/cart.js";
import { placeOrder } from "../lib/backend.js";
import { useFormValidator } from "../lib/useFormValidator.js";
import { FieldError } from "../components/Field.jsx";
import { Icon, Arabic, Modal } from "../components/ui.jsx";

const METHODS = {
  fawry: { label: "Fawry Pay", arabic: "فوري", icon: "storefront", text: "Get a reference code by SMS and pay at any Fawry kiosk, pharmacy or supermarket within 24 hours.", perks: ["180,000+ payment outlets", "Activation right after payment"], button: "Confirm Order & Generate Fawry Code", recommended: true },
  wallet: { label: "Mobile Wallets & InstaPay", arabic: "المحافظ الإلكترونية", icon: "smartphone", text: "Vodafone Cash, Orange Cash, Etisalat Cash, WE Pay or InstaPay transfer from your phone.", perks: ["Payment request sent to your phone", "No card needed"], button: "Confirm Order & Pay with Wallet" },
  card: { label: "Credit / Debit Card", arabic: "ميزة، فيزا، ماستركارد", icon: "credit_card", text: "Meeza, Visa or Mastercard through the bank's secure 3-D Secure page. Card details are never entered on BacZone.", perks: ["3-D Secure OTP verification", "Card details stay with your bank"], button: "Confirm Order & Continue to Card Payment" },
};

const RULES = {
  "full-name": (v) => (v.trim().length >= 3 && /\s/.test(v.trim()) ? "" : "Enter the student’s full name (first and last name)."),
  grade: (v) => (v ? "" : "Choose your academic level."),
  email: (v) => (isEmail(v) ? "" : "Enter a valid email address, e.g. name@example.com."),
  phone: (v) => (isEgyptianMobile(v) ? "" : "Enter an Egyptian mobile number: 11 digits starting with 010, 011, 012 or 015."),
  "guardian-phone": (v) => (isEgyptianMobile(v) ? "" : "Enter the parent’s Egyptian mobile number, or untick the parent alerts option."),
  governorate: (v) => (v ? "" : "Choose the governorate for delivery."),
  district: (v) => (v.trim().length >= 2 ? "" : "Enter your district or neighbourhood."),
  address: (v) => (v.trim().length >= 6 ? "" : "Enter the street, building and apartment so the courier can find you."),
  terms: (c) => (c ? "" : "Please accept the terms to continue."),
};

const PAYMENT_METHOD = { fawry: "fawry", wallet: "wallet", card: "card" };

function Field({ id, label, required, type, iconName, autoComplete, inputMode, placeholder, value, hint, wide, errors, children }) {
  const describedBy = [hint ? id + "-hint" : "", id + "-error"].filter(Boolean).join(" ");
  return (
    <div className={"field" + (wide ? " field--wide" : "")}>
      <label className="field__label" htmlFor={id}>{label}{required ? <> <span className="field__req" aria-hidden="true">*</span></> : <> <span className="field__optional">(optional)</span></>}</label>
      {type === "select" ? (
        <select className="select" id={id} name={id} required={required} aria-describedby={describedBy} defaultValue="">{children}</select>
      ) : (
        <div className="input-icon">
          <Icon name={iconName || "edit"} />
          <input className="input" id={id} name={id} type={type || "text"} required={required} autoComplete={autoComplete} inputMode={inputMode} placeholder={placeholder || ""} defaultValue={value || ""} aria-describedby={describedBy} />
        </div>
      )}
      {hint ? <p className="field__hint" id={id + "-hint"}>{hint}</p> : null}
      <FieldError id={id} errors={errors} />
    </div>
  );
}

function StepHead({ number, id, title, subtitle, iconName }) {
  return (
    <div className="step__head">
      <span className="step__num">{number}</span>
      <div><h2 className="step__title"><span id={id}>{title}</span></h2><p className="step__subtitle">{subtitle}</p></div>
      <Icon name={iconName} className="step__icon" />
    </div>
  );
}

function CopyButton({ text }) {
  const [label, setLabel] = useState("Copy");
  function done(ok) { setLabel(ok ? "Copied!" : "Copy failed"); setTimeout(() => setLabel("Copy"), 2000); }
  return (
    <button type="button" className="btn btn--secondary btn--sm" onClick={() => {
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      else done(false);
    }}><Icon name="content_copy" /><span>{label}</span></button>
  );
}

function PaymentDetails({ order }) {
  if (order.method === "fawry") {
    return (
      <>
        <p className="pay-code__label">Your Fawry reference code</p>
        <div className="pay-code"><span className="pay-code__value">{order.code.replace(/(\d{3})(?=\d)/g, "$1 ")}</span><CopyButton text={order.code} /></div>
        <ol className="pay-steps"><li>Go to any Fawry outlet or open the myFawry app.</li><li>Choose <strong>BacZone</strong> and enter the reference code.</li><li>Pay {formatPrice(order.total)} within 24 hours — your courses unlock automatically.</li></ol>
      </>
    );
  }
  if (order.method === "wallet") {
    return (
      <>
        <p className="pay-code__label">Wallet payment request</p>
        <div className="pay-code"><span className="pay-code__value">{order.code.slice(0, 8)}</span><CopyButton text={order.code.slice(0, 8)} /></div>
        <ol className="pay-steps"><li>A payment request for {formatPrice(order.total)} would be sent to <strong>{order.phone}</strong>.</li><li>Approve it in your wallet app with your PIN.</li><li>Your courses unlock as soon as the payment is confirmed.</li></ol>
      </>
    );
  }
  return <ol className="pay-steps"><li>On the live site you would now be sent to your bank&rsquo;s secure 3-D Secure page.</li><li>Card details are entered only on the bank&rsquo;s page — never on BacZone.</li><li>After the OTP check, your courses unlock immediately.</li></ol>;
}

function Receipt({ order }) {
  useEffect(() => { document.title = "Order " + order.number + " | BacZone"; }, [order]);
  return (
    <main id="main">
      <section className="section"><div className="container">
        <div className="panel receipt">
          <span className="receipt__icon"><Icon name="task_alt" /></span>
          <span className="badge badge--secondary">Demonstration Mode</span>
          <h1>Thank you, {order.name.split(" ")[0]}!</h1>
          <p>Order <strong>{order.number}</strong> is registered. Pay with {METHODS[order.method].label} to activate your courses{order.physical ? " and dispatch your printed books" : ""}.</p>
          <div className="receipt__pay"><PaymentDetails order={order} /></div>
          <ul className="order-items" role="list">
            {order.items.map((item) => (
              <li className="order-item" key={item.key}><span className="order-item__media"><img src={item.image} alt="" width="64" height="64" /></span>
                <span className="order-item__text"><strong>{item.title}</strong>{item.subtitle}{item.qty > 1 ? " • ×" + item.qty : ""}</span>
                <span className="order-item__price">{formatPrice(item.price * item.qty)}</span></li>
            ))}
          </ul>
          <div className="order-total"><span>Total</span><strong>{formatNumber(order.total)} <small>EGP</small></strong></div>
          <div className="receipt__actions">
            <Link className="btn btn--primary" to="/"><Icon name="home" />Back to Home</Link>
            <Link className="btn btn--secondary" to="/courses">Browse More Courses</Link>
          </div>
        </div>
      </div></section>
    </main>
  );
}

export default function Checkout() {
  Cart.useCart();
  const user = storage.get("baczone-user", null) || {};
  const [order, setOrder] = useState(null);
  const [modal, setModal] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState("fawry");
  const [guardian, setGuardian] = useState(false);
  const [gov, setGov] = useState("");
  const items = Cart.items();
  const physical = Cart.hasPhysical();
  const discount = Cart.discount();
  const delivery = Cart.delivery();
  const total = Cart.total();
  const ref = useRef(null);

  const form = useFormValidator({
    formId: "checkout-form", rules: RULES, summaryText: "before confirming your order.",
    onValid: () => {
      const g = (id) => document.getElementById(id);
      const value = (id) => (g(id) ? g(id).value.trim() : "");
      const purchased = Cart.items();
      const payload = {
        items: purchased.map((i) => ({ type: i.type, slug: i.id, qty: i.qty })),
        couponCode: Cart.couponCode(),
        paymentMethod: PAYMENT_METHOD[method] || "fawry",
        shippingAddress: {
          name: value("full-name"),
          phone: value("phone"),
          governorate: value("governorate"),
          city: value("district"),
          street: value("address"),
          building: "",
          notes: value("notes"),
        },
      };
      setSubmitError("");
      setBusy(true);
      placeOrder(payload)
        .then((created) => {
          Cart.load().catch(() => {});
          setOrder({
            number: created.orderNumber,
            code: created.paymentRef || String(created.orderNumber).replace(/\D/g, ""),
            method,
            total: created.total,
            items: purchased,
            name: payload.shippingAddress.name,
            phone: payload.shippingAddress.phone,
            physical: purchased.some((i) => i.physical),
          });
          setModal(true);
          window.scrollTo(0, 0);
        })
        .catch((error) => setSubmitError(error && error.message ? error.message : "The order could not be created. Try again."))
        .finally(() => setBusy(false));
    },
  });

  useEffect(() => {
    if (order) return;
    document.title = "Secure Checkout | BacZone";
    document.body.classList.add("has-sticky-cta");
    return () => document.body.classList.remove("has-sticky-cta");
  }, [order]);
  useEffect(() => { if (order) document.body.classList.remove("has-sticky-cta"); }, [order]);
  useEffect(() => {
    if (guardian) document.getElementById("guardian-phone")?.focus();
  }, [guardian]);

  if (!order && !Cart.isReady()) return <main id="main" />;
  if (!order && items.length === 0) return <Navigate to="/cart" replace />;
  if (order) {
    return (
      <>
        <Receipt order={order} />
        {modal ? (
          <Modal eyebrow="Demonstration Mode" title="Enrollment Registered!" onClose={() => setModal(false)}
            actions={<>
              <Link className="btn btn--outline" to="/courses">Browse More Courses</Link>
              <button type="button" className="btn btn--primary" onClick={() => setModal(false)}>View Receipt</button>
            </>}>
            <p>Order <strong>{order.number}</strong> for {formatPrice(order.total)} was created in demo mode. Nothing was charged.</p>
            <PaymentDetails order={order} />
          </Modal>
        ) : null}
      </>
    );
  }

  const govInfo = GOVERNORATES.find((g) => g.name === gov);
  const count = Cart.count();
  const err = form.errors;

  return (
    <main id="main">
      <section className="page-top">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><ol>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/cart">Your Cart</Link></li>
            <li><span aria-current="page">Checkout</span></li>
          </ol></nav>
          <div className="checkout-head">
            <span className="badge badge--secondary"><Icon name="verified_user" />Ministry-Aligned Curriculum Partner</span>
            <h1>Secure Academic Checkout &amp; Enrollment</h1>
            <p>Activate your Thanawya course access and arrange printed book delivery for the {SITE.academicYear} academic year.</p>
          </div>
        </div>
      </section>
      <section className="section section--tight-top"><div className="container detail-layout checkout-layout">
        <form className="checkout-form" id="checkout-form" noValidate onSubmit={form.onSubmit} ref={ref}>
          <div className="notice form-errors" role="alert" tabIndex={-1} hidden={!form.summary}>
            {form.summary ? <>
              <Icon name="error" /><span><strong>Please fix {form.summary.count}{form.summary.count === 1 ? " field" : " fields"}</strong> before confirming your order.</span>
            </> : null}
          </div>

          <section className="panel step" aria-labelledby="step-1-title">
            <StepHead number="01" id="step-1-title" title="Student Academic Profile" subtitle="Used for your student portal and test results" iconName="badge" />
            <div className="step__grid">
              <Field id="full-name" label="Student full name" required iconName="person" autoComplete="name" placeholder="e.g. Karim Ahmed Mansour" value={user.name} errors={err} />
              <Field id="grade" label="Academic level" type="select" required errors={err}>
                <option value="">Select your grade</option>
                {Object.keys(GRADES).map((k) => <option key={k} value={k}>{GRADES[k].label} ({GRADES[k].arabicLabel})</option>)}
              </Field>
              <Field id="email" label="Email" type="email" required iconName="alternate_email" autoComplete="email" placeholder="name@example.com" value={user.email} errors={err} />
              <Field id="phone" label="Student WhatsApp number" type="tel" required iconName="smartphone" autoComplete="tel" inputMode="tel" placeholder="01X XXXX XXXX" hint="Egyptian mobile number, e.g. 010 1234 5678" errors={err} />
            </div>
            <label className="check-card">
              <input type="checkbox" id="guardian-alerts" name="guardian-alerts" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
              <span><strong>Send timetable, quiz grades and TA alerts to a parent&rsquo;s WhatsApp</strong>Optional — you can change this later in your portal.</span>
            </label>
            <div className="step__grid" hidden={!guardian}>
              <Field id="guardian-phone" label={<>Parent&rsquo;s WhatsApp number</>} type="tel" required iconName="family_restroom" inputMode="tel" placeholder="01X XXXX XXXX" errors={err} />
            </div>
          </section>

          {physical ? (
            <section className="panel step" aria-labelledby="step-2-title">
              <StepHead number="02" id="step-2-title" title="Printed Book Delivery" subtitle="Doorstep courier for the printed books in your order" iconName="local_shipping" />
              <div className="step__grid">
                <div className="field">
                  <label className="field__label" htmlFor="governorate">Governorate <span className="field__req" aria-hidden="true">*</span></label>
                  <select className="select" id="governorate" name="governorate" required aria-describedby="governorate-error" value={gov} onChange={(e) => setGov(e.target.value)}>
                    <option value="">Select governorate</option>
                    {GOVERNORATES.map((g) => <option key={g.name} value={g.name}>{g.name} ({g.arabic})</option>)}
                  </select>
                  <FieldError id="governorate" errors={err} />
                </div>
                <Field id="district" label="District / neighbourhood" required iconName="location_city" autoComplete="address-level2" placeholder="e.g. Dokki" errors={err} />
                <Field id="address" label={<>Street address &amp; apartment</>} required iconName="home_pin" autoComplete="street-address" placeholder="e.g. 14 Mossadak St, Floor 4, Apt 8" wide errors={err} />
                <Field id="notes" label="Courier instructions" iconName="sticky_note_2" placeholder="e.g. Deliver after 2 PM" wide errors={err} />
              </div>
              <p className="step__note"><Icon name="schedule" className="icon--sm" />
                {govInfo ? <>Estimated delivery to {govInfo.name}: <strong>{govInfo.fast ? "within 48 hours" : "within 72 hours"}</strong>.</> : <>Estimated delivery: <strong>48–72 hours</strong> depending on your governorate.</>}</p>
            </section>
          ) : (
            <section className="panel step step--muted" aria-labelledby="step-2-title">
              <StepHead number="02" id="step-2-title" title="No Delivery Needed" subtitle="Your order contains online courses only — no shipping fee" iconName="cloud_done" />
            </section>
          )}

          <section className="panel step" aria-labelledby="step-3-title">
            <StepHead number="03" id="step-3-title" title="Payment Method" subtitle="Local Egyptian payment options with no extra fees" iconName="payments" />
            <fieldset className="pay-options">
              <legend className="visually-hidden">Choose a payment method</legend>
              {Object.keys(METHODS).map((key) => {
                const m = METHODS[key];
                return (
                  <label className="pay-option" key={key}>
                    <input type="radio" name="payment" value={key} checked={method === key} onChange={() => setMethod(key)} />
                    <span className="pay-option__body">
                      <span className="pay-option__title">{m.label} <Arabic text={"(" + m.arabic + ")"} />{m.recommended ? <> <span className="badge badge--primary">Recommended</span></> : null}</span>
                      <span className="pay-option__text">{m.text}</span>
                      <span className="pay-option__perks">{m.perks.map((p) => <span key={p}><Icon name="check" className="icon--sm" />{p}</span>)}</span>
                    </span>
                    <Icon name={m.icon} className="pay-option__icon" />
                  </label>
                );
              })}
            </fieldset>
            <ul className="secure-list" role="list">
              <li><Icon name="lock" className="icon--sm" />Encrypted connection (TLS 1.3)</li>
              <li><Icon name="account_balance" className="icon--sm" />Payments handled by CBE-licensed gateways</li>
            </ul>
          </section>
        </form>

        <aside className="detail-layout__aside" aria-label="Order summary">
          <div className="panel order-card">
            <div className="summary__head"><h2 className="panel__title">Enrollment Summary</h2><span className="badge badge--secondary">{count}{count === 1 ? " Item" : " Items"}</span></div>
            <ul className="order-items" role="list">
              {items.map((item) => (
                <li className="order-item" key={item.key}>
                  <span className="order-item__media"><img src={item.image} alt="" width="64" height="64" loading="lazy" /><span className="order-item__type">{item.physical ? "Printed" : "Digital"}</span></span>
                  <span className="order-item__text"><strong>{item.title}</strong>{item.subtitle}{item.qty > 1 ? " • ×" + item.qty : ""}</span>
                  <span className="order-item__price">{formatPrice(item.price * item.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="summary__rows">
              <div><dt>Subtotal</dt><dd>{formatPrice(Cart.subtotal())}</dd></div>
              {discount ? <div className="summary__minus"><dt>Coupon ({SITE.coupon.code})</dt><dd>−{formatPrice(discount)}</dd></div> : null}
              {delivery ? <div><dt>Courier delivery</dt><dd>{formatPrice(delivery)}</dd></div> : null}
            </dl>
            <div className="order-total"><span>Total payable<small>Inclusive of VAT</small></span><strong>{formatNumber(total)} <small>EGP</small></strong></div>
            <label className="check-card">
              <input type="checkbox" id="terms" name="terms" form="checkout-form" aria-describedby="terms-error" />
              <span>I agree to the BacZone academic integrity terms and understand that courses are licensed for one student account.</span>
            </label>
            <FieldError id="terms" errors={err} />
            <button type="submit" className="btn btn--primary btn--block confirm-btn" form="checkout-form" disabled={busy}><Icon name="receipt_long" /><span>{busy ? "Confirming…" : METHODS[method].button + " (" + formatPrice(total) + ")"}</span></button>
            {submitError ? <p className="field__error" role="alert">{submitError}</p> : null}
            <p className="notice demo-note"><Icon name="info" /><span><strong>Demonstration mode:</strong> confirming simulates the payment step and shows example payment instructions. No money is taken and no card details are collected.</span></p>
            <ul className="mini-tiles" role="list">
              <li><Icon name="autorenew" /><strong>14-Day Refund</strong>If a course isn&rsquo;t for you</li>
              <li><Icon name="support_agent" /><strong>Teacher Support</strong>Dedicated teaching assistants</li>
            </ul>
          </div>
        </aside>
      </div></section>
      <div className="sticky-cta" role="region" aria-label="Confirm order">
        <span className="sticky-cta__price"><small>Total payable</small><span className="price"><span className="price__current">{formatNumber(total)}</span><span className="price__currency">EGP</span></span></span>
        <button type="submit" className="btn btn--primary" form="checkout-form"><Icon name="lock" />Confirm Order</button>
      </div>
    </main>
  );
}
