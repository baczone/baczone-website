import { Link } from "react-router-dom";
import { SITE } from "../data.js";
import { formatNumber } from "../lib/utils.js";
import { useTitle, useScrollToHash } from "../components/ui.jsx";

export default function NotFound() {
  useTitle("Page Not Found | BacZone");useScrollToHash();
  return (
    <main id="main">
<section className="section">
            <div className="container">
                <div className="not-found">
                    <p className="not-found__code" aria-hidden="true">4<span className="icon">menu_book</span>4</p>
                    <span className="eyebrow">Error 404</span>
                    <h1>This page isn’t on the syllabus</h1>
                    <p className="not-found__text">The link may be broken, or the page may have moved. Pick up where you left off with one of these:</p>

                    <ul className="quick-links" role="list">
                        <li>
                            <Link className="quick-link" to="/">
                                <span className="quick-link__icon"><span className="icon" aria-hidden="true">home</span></span>
                                <span><strong>Home</strong>Start from the beginning</span>
                            </Link>
                        </li>
                        <li>
                            <Link className="quick-link" to="/courses">
                                <span className="quick-link__icon"><span className="icon" aria-hidden="true">school</span></span>
                                <span><strong>Courses</strong>By grade and subject</span>
                            </Link>
                        </li>
                        <li>
                            <Link className="quick-link" to="/teachers">
                                <span className="quick-link__icon"><span className="icon" aria-hidden="true">groups</span></span>
                                <span><strong>Teachers</strong>Meet the faculty</span>
                            </Link>
                        </li>
                        <li>
                            <Link className="quick-link" to="/books">
                                <span className="quick-link__icon"><span className="icon" aria-hidden="true">auto_stories</span></span>
                                <span><strong>Books</strong>Printed study guides</span>
                            </Link>
                        </li>
                    </ul>

                    <p className="not-found__help">Still lost? Email <a className="text-link" href={"mailto:" + SITE.contact.email}><span>{SITE.contact.email}</span></a></p>
                </div>
            </div>
        </section>

    </main>
  );
}
