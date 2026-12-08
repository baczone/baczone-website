import { Link } from "react-router-dom";
import { SITE } from "../data.js";
import { formatNumber } from "../lib/utils.js";
import { useTitle, useMeta, useScrollToHash } from "../components/ui.jsx";

export default function About() {
  useTitle("About BacZone | Our Story, Mission & Educators");useMeta("Why BacZone exists: a calm, structured digital sanctuary that connects Egyptian secondary students with the country's most respected teachers.", "/about");useScrollToHash();
  return (
    <main id="main">
<section className="about-hero">
            <div className="container about-hero__grid">
                <div className="about-hero__content">
                    <p className="badge badge--surface about-hero__badge"><span className="icon" aria-hidden="true">verified</span> Ministry of Education Aligned</p>
                    <h1>Empowering Egypt’s Next Generation of <em>Scholars</em></h1>
                    <p className="about-hero__lead">Transforming Egyptian secondary education with elite mentorship, accessible technology, and structured academic roadmaps designed to take the pressure out of national examinations.</p>
                    <div className="about-hero__actions">
                        <Link className="btn btn--primary" to="/courses">Discover Our Curriculum <span className="icon" aria-hidden="true">arrow_forward</span></Link>
                        <a className="btn btn--secondary" href="#founding-story"><span className="icon" aria-hidden="true">history_edu</span> Our Founding Story</a>
                    </div>
                </div>

                <div className="about-hero__visual">
                    <figure className="photo-card">
                        <img src="/image/about-hero-1.jpg" alt="A secondary student in a headscarf writing notes at a desk surrounded by textbooks" width="512" height="279" fetchPriority="high" />
                        <figcaption className="photo-card__caption">
                            <span className="photo-card__tag">Cairo Academic Sanctuary</span>
                            <span className="photo-card__text">Structured mastery over memorisation.</span>
                        </figcaption>
                    </figure>
                    <div className="mini-float">
                        <span className="mini-float__icon"><span className="icon" aria-hidden="true">auto_stories</span></span>
                        <span>
                            <strong>3rd Thanawya</strong>
                            <span>Comprehensive Syllabus</span>
                        </span>
                    </div>
                </div>
            </div>
        </section>
<section className="about-stats" aria-label="BacZone in numbers">
            <div className="container">
                <ul className="stat-grid" role="list">
                    <li className="stat-card">
                        <span className="stat-card__head">Students <span className="icon" aria-hidden="true">groups</span></span>
                        <span className="stat-card__value">{formatNumber(SITE.stats.students) + "+"}</span>
                        <span className="stat-card__desc">Active secondary scholars across <span>{SITE.stats.governorates}</span> governorates</span>
                    </li>
                    <li className="stat-card">
                        <span className="stat-card__head">Educators <span className="icon" aria-hidden="true">psychology</span></span>
                        <span className="stat-card__value">{SITE.stats.teachers + "+"}</span>
                        <span className="stat-card__desc">Handpicked senior national certified teachers</span>
                    </li>
                    <li className="stat-card">
                        <span className="stat-card__head">Success <span className="icon" aria-hidden="true">workspace_premium</span></span>
                        <span className="stat-card__value">{SITE.stats.successRate + "%"}</span>
                        <span className="stat-card__desc">Thanawya Amma pass rate and top-tier university placement</span>
                    </li>
                    <li className="stat-card">
                        <span className="stat-card__head">Appraisal <span className="icon" aria-hidden="true">grade</span></span>
                        <span className="stat-card__value">{SITE.stats.rating + "/5"}</span>
                        <span className="stat-card__desc">Verified student and parent trust rating</span>
                    </li>
                </ul>
            </div>
        </section>
<section className="section" id="founding-story" aria-labelledby="story-title">
            <div className="container story">
                <div className="story__text">
                    <span className="eyebrow eyebrow--rule">Our Heritage & Genesis</span>
                    <h2 id="story-title">Born from the Realities of Egypt’s Toughest Academic Test</h2>
                    <p>For decades, <strong>Thanawya Amma</strong> has stood at the centre of Egyptian family life: a high-stakes academic marathon of exhausting commutes between private tutoring centres, disconnected revision materials, and mounting student anxiety.</p>
                    <p>BacZone was founded by university faculty and former national top-ranking students who believed that real mastery should not depend on geography or chaotic centre timetables. By bringing Egypt’s most respected senior teachers onto one calm digital platform, BacZone turns scattered lessons into rigorous, systematic learning paths.</p>
                    <p>From Dokki and Heliopolis to Mansoura, Alexandria, and Aswan, we connect ambitious students with the nation’s sharpest academic minds, offering peace of mind through predictable progress, certified content, and empathetic guidance.</p>
                    <div className="story__points">
                        <div className="point-card">
                            <h3 className="point-card__title">Decentralised Quality</h3>
                            <p>Cairo’s foremost educators, available equally in every Egyptian governorate.</p>
                        </div>
                        <div className="point-card">
                            <h3 className="point-card__title">Zero Sensory Clutter</h3>
                            <p>A calm, distraction-free study space built for deep focus.</p>
                        </div>
                    </div>
                </div>

                <div className="story__visual">
                    <figure className="photo-card photo-card--plain">
                        <img src="/image/our-heritage-1.jpg" alt="A senior physics teacher explaining equations on a whiteboard in a recording studio" width="512" height="279" loading="lazy" />
                    </figure>
                    <div className="mini-float mini-float--left">
                        <span className="mini-float__icon"><span className="icon" aria-hidden="true">school</span></span>
                        <span>
                            <strong>National Standard</strong>
                            <span>Synced with the Ministry’s <span>{SITE.academicYear}</span> exam blueprints.</span>
                        </span>
                    </div>
                </div>
            </div>
        </section>
<section className="section section--tinted" aria-labelledby="purpose-title">
            <div className="container">
                <div className="section-header section-header--center">
                    <div className="section-header__text">
                        <span className="eyebrow">Purpose & Horizon</span>
                        <h2 id="purpose-title">Guiding Every Aspirant with Dignity</h2>
                    </div>
                </div>
                <div className="purpose-grid">
                    <article className="purpose-card">
                        <span className="purpose-card__icon"><span className="icon" aria-hidden="true">explore</span></span>
                        <span className="eyebrow">Our Mission</span>
                        <h3 className="purpose-card__title">Democratising Elite Academic Preparation</h3>
                        <p>To deliver world-class, curriculum-aligned learning that is accessible from Cairo to Aswan with zero friction. We build learning tools that let students master complex science and humanities concepts at their own pace, free from logistical fatigue.</p>
                        <p className="purpose-card__foot"><span className="icon icon--sm" aria-hidden="true">check_circle</span> <span>Comprehensive Curricula • <span>{SITE.stats.governorates}</span> Governorates • Fair Access</span></p>
                    </article>
                    <article className="purpose-card">
                        <span className="purpose-card__icon purpose-card__icon--rose"><span className="icon" aria-hidden="true">visibility</span></span>
                        <span className="eyebrow">Our Vision</span>
                        <h3 className="purpose-card__title">The Academic Sanctuary of the Arab World</h3>
                        <p>To become the gold-standard digital sanctuary for secondary scholars across Egypt and the wider region, where high-stakes exams build genuine curiosity instead of dread, and exam candidates become lifelong learners.</p>
                        <p className="purpose-card__foot"><span className="icon icon--sm" aria-hidden="true">verified</span> <span>Pioneering Teaching Standards • Student Well-Being First</span></p>
                    </article>
                </div>
            </div>
        </section>
<section className="section" id="values" aria-labelledby="values-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Our Foundation</span>
                        <h2 id="values-title">Core Values That Direct Every Lecture</h2>
                    </div>
                </div>
                <ul className="card-grid values-grid" role="list">
                    <li className="value-card">
                        <span className="value-card__icon"><span className="icon" aria-hidden="true">balance</span></span>
                        <h3 className="value-card__title">Academic Rigour</h3>
                        <p>No superficial shortcuts. We drill core scientific theorems, critical language analysis, and analytical proofs until problem-solving becomes second nature.</p>
                    </li>
                    <li className="value-card">
                        <span className="value-card__icon"><span className="icon" aria-hidden="true">policy</span></span>
                        <h3 className="value-card__title">Unwavering Integrity</h3>
                        <p>Accurate, fully attributed lesson notes without exaggeration. Our assessments reflect the real national exam difficulty and marking scheme.</p>
                    </li>
                    <li className="value-card">
                        <span className="value-card__icon"><span className="icon" aria-hidden="true">hub</span></span>
                        <h3 className="value-card__title">Total Accessibility</h3>
                        <p>Video that streams smoothly on slower regional networks, with printable study guides for students who need to save mobile data.</p>
                    </li>
                    <li className="value-card">
                        <span className="value-card__icon"><span className="icon" aria-hidden="true">favorite</span></span>
                        <h3 className="value-card__title">Student Empathy</h3>
                        <p>We understand the psychological toll of Thanawya Amma, so every lesson replaces panic with steady, measured encouragement.</p>
                    </li>
                </ul>
            </div>
        </section>
<section className="section section--tinted" aria-labelledby="together-title">
            <div className="container">
                <div className="section-header section-header--center">
                    <div className="section-header__text">
                        <span className="eyebrow">Purpose-Built Architecture</span>
                        <h2 id="together-title">Why Students & Educators Excel Together</h2>
                    </div>
                    <p className="section-header__desc">One platform designed to remove the everyday frustrations of Egyptian secondary learning, for both sides of the classroom.</p>
                </div>

                <div className="audience-grid">
                    <article className="audience-card">
                        <div className="audience-card__head">
                            <span className="audience-card__icon"><span className="icon" aria-hidden="true">school</span></span>
                            <div>
                                <h3 className="audience-card__title">For Students & Parents</h3>
                                <p className="audience-card__subtitle">Confidence, structure, and instant clarity on every unit.</p>
                            </div>
                        </div>
                        <ol className="feature-list" role="list">
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">01</span>
                                <div>
                                    <h4>Structured Lesson Playlists</h4>
                                    <p>Sequential, topic-by-topic breakdowns aligned with the national curriculum, so students never skip a prerequisite.</p>
                                </div>
                            </li>
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">02</span>
                                <div>
                                    <h4>24/7 Teaching Assistant Q&A</h4>
                                    <p>Stuck on a tricky derivative or an organic mechanism? Verified teaching assistants reply with step-by-step explanations, usually within minutes.</p>
                                </div>
                            </li>
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">03</span>
                                <div>
                                    <h4>Printable Revision Booklets</h4>
                                    <p>Condensed summary notebooks with verified past paper questions, formula sheets, and common exam trap warnings.</p>
                                </div>
                            </li>
                        </ol>
                    </article>

                    <article className="audience-card">
                        <div className="audience-card__head">
                            <span className="audience-card__icon audience-card__icon--rose"><span className="icon" aria-hidden="true">co_present</span></span>
                            <div>
                                <h3 className="audience-card__title">For Senior Teachers & Authors</h3>
                                <p className="audience-card__subtitle">Reach students nationwide without centre logistics or piracy worries.</p>
                            </div>
                        </div>
                        <ol className="feature-list" role="list">
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">01</span>
                                <div>
                                    <h4>Protected Video Hosting</h4>
                                    <p>Secure streaming with per-student watermarks discourages screen recording while keeping every whiteboard line sharp.</p>
                                </div>
                            </li>
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">02</span>
                                <div>
                                    <h4>Automated Homework Quizzes</h4>
                                    <p>Auto-graded quizzes check understanding and unlock the next lecture only once the core ideas are secure.</p>
                                </div>
                            </li>
                            <li className="feature-list__item">
                                <span className="feature-list__num" aria-hidden="true">03</span>
                                <div>
                                    <h4>Transparent Student Analytics</h4>
                                    <p>Live class reports show completion rates and the most common quiz mistakes, with optional progress updates for parents.</p>
                                </div>
                            </li>
                        </ol>
                    </article>
                </div>
            </div>
        </section>
<section className="section" aria-labelledby="leadership-title">
            <div className="container">
                <div className="section-header">
                    <div className="section-header__text">
                        <span className="eyebrow">Academic Leadership</span>
                        <h2 id="leadership-title">Guided by Seasoned Educators</h2>
                    </div>
                    <p className="section-header__desc">Our advisory council combines decades of secondary classroom leadership with modern educational technology.</p>
                </div>
                <div className="card-grid leaders-grid">
                    <article className="leader-card">
                        <div className="leader-card__photo">
                            <img src="/image/phscail-14.jpg" alt="Portrait of Dr. Tarek El-Kashif" width="800" height="1200" loading="lazy" />
                        </div>
                        <div className="leader-card__body">
                            <span className="eyebrow">Academic Director • Pure Sciences</span>
                            <h3 className="leader-card__name">Dr. Tarek El-Kashif</h3>
                            <p>Former senior physics inspector for the Giza Educational Directorate, with 26 years guiding students to top-ten national placements in the sciences division.</p>
                            <p className="leader-card__cred"><span>Cairo University • Ph.D. Physics</span><span className="icon icon--sm" aria-hidden="true">verified_user</span></p>
                        </div>
                    </article>
                    <article className="leader-card">
                        <div className="leader-card__photo">
                            <img src="/image/Arabic-15.jpg" alt="Portrait of Prof. Mona Abdel-Rahman" width="320" height="320" loading="lazy" />
                        </div>
                        <div className="leader-card__body">
                            <span className="eyebrow">Chief Pedagogical Officer</span>
                            <h3 className="leader-card__name">Prof. Mona Abdel-Rahman</h3>
                            <p>Curriculum design consultant and author of secondary Arabic literature reviews, specialising in student diagnostics and exam psychology.</p>
                            <p className="leader-card__cred"><span>Ain Shams University • Ed.D.</span><span className="icon icon--sm" aria-hidden="true">verified_user</span></p>
                        </div>
                    </article>
                    <article className="leader-card">
                        <div className="leader-card__photo">
                            <img src="/image/math-13.jpg" alt="Portrait of Eng. Hisham Zahran" width="1200" height="800" loading="lazy" />
                        </div>
                        <div className="leader-card__body">
                            <span className="eyebrow">Head of Digital Learning</span>
                            <h3 className="leader-card__name">Eng. Hisham Zahran</h3>
                            <p>First-place national Thanawya alumnus and the architect of BacZone’s low-latency streaming and adaptive quiz system.</p>
                            <p className="leader-card__cred"><span>Cairo University • MIT Media Lab</span><span className="icon icon--sm" aria-hidden="true">verified_user</span></p>
                        </div>
                    </article>
                </div>
            </div>
        </section>
<section className="section section--tight-top" aria-label="Student voice">
            <div className="container">
                <div className="voice">
                    <figure className="voice__quote">
                        <span className="badge badge--surface"><span className="icon" aria-hidden="true">public</span> Across Egypt</span>
                        <blockquote>
                            <p>“BacZone gave me back three hours every day that I used to lose in Cairo traffic between private lessons.”</p>
                        </blockquote>
                        <figcaption>— <strong>Farida N.</strong>, 3rd Secondary (Science Division), scored 97.8% and was admitted to Kasr Al-Ainy Faculty of Medicine.</figcaption>
                    </figure>
                    <ul className="voice__stats" role="list">
                        <li className="voice__stat">
                            <span className="voice__stat-icon"><span className="icon" aria-hidden="true">speed</span></span>
                            <span><strong>3.2 Hours Saved</strong> Average daily travel time reclaimed</span>
                        </li>
                        <li className="voice__stat">
                            <span className="voice__stat-icon"><span className="icon" aria-hidden="true">verified</span></span>
                            <span><strong>100% Curriculum</strong> Fully validated against ministry standards</span>
                        </li>
                    </ul>
                </div>
            </div>
        </section>
<section className="section">
            <div className="container">
                <div className="closing-cta">
                    <span className="icon closing-cta__watermark" aria-hidden="true">menu_book</span>
                    <span className="eyebrow">Your Academic Path Begins Here</span>
                    <h2>Ready to Elevate Your Academic Standing?</h2>
                    <p>Join over <span>{formatNumber(SITE.stats.students)}</span> Egyptian students mastering their curriculum with BacZone, or bring your teaching to our platform.</p>
                    <div className="closing-cta__actions">
                        <Link className="btn btn--primary" to="/courses"><span className="icon" aria-hidden="true">school</span> Explore Courses</Link>
                        <a className="btn btn--outline" href={"mailto:" + SITE.contact.email + "?subject=Teacher%20Application"}><span className="icon" aria-hidden="true">assignment_ind</span> Join as a Teacher</a>
                    </div>
                    <ul className="closing-cta__checks" role="list">
                        <li><span className="icon icon--sm" aria-hidden="true">check</span> Instant Portal Access</li>
                        <li><span className="icon icon--sm" aria-hidden="true">check</span> All 3 Secondary Years</li>
                        <li><span className="icon icon--sm" aria-hidden="true">check</span> Official Ministry Blueprints</li>
                    </ul>
                </div>
            </div>
        </section>

    </main>
  );
}
