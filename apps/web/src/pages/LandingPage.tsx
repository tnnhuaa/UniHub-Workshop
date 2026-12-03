import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  MapPin,
  ArrowRight,
  QrCode,
  Ticket,
  Clock,
  Play,
  Pause,
  ChevronDown,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchWorkshops, type WorkshopApiDto } from '../lib/unihubApi.ts';
import './landing-page.css';

type LoadState =
  | { status: 'loading' }
  | { status: 'success'; workshop: WorkshopApiDto | null }
  | { status: 'error' };

/** Demo review pool — empty by default. Replace with approved real feedback. */
const REAL_REVIEWS: { quote: string; name: string }[] = [];

const shortDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const shortTime = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});
const priceLabel = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

/** Preview tiles shown when no real reviews exist yet. */
const PREVIEW_TILES = [
  {
    label: 'Product preview',
    title: 'Workshop schedule',
    desc: 'See sessions by date, room, and category.',
  },
  {
    label: 'Product preview',
    title: 'Registration ticket',
    desc: 'Confirm your spot in one tap from the listing.',
  },
  {
    label: 'Product preview',
    title: 'QR check-in',
    desc: 'Show your code at the door — no app install needed.',
  },
];

export default function LandingPage() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let current = true;
    void fetchWorkshops({
      status: 'published',
      startFrom: new Date().toISOString(),
      pageSize: 1,
    })
      .then((result) => {
        if (current) {
          setState(
            result.ok && Array.isArray(result.data)
              ? { status: 'success', workshop: result.data[0] ?? null }
              : { status: 'error' },
          );
        }
      })
      .catch(() => {
        if (current) setState({ status: 'error' });
      });
    return () => {
      current = false;
    };
  }, []);

  return (
    <div className="unihub-landing">
      <a href="#main" className="uh-skip">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <HeroSection loadState={state} />
        <HowItWorksSection />
        <FeedbackSection />
        <ClosingSection />
      </main>
      <SiteFooter />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function SiteHeader() {
  return (
    <header className="uh-header">
      <div className="uh-header__inner">
        <Link to="/" className="uh-wordmark">
          <span className="uh-wordmark__dot" aria-hidden="true" />
          UniHub
        </Link>
        <nav className="uh-nav" aria-label="Primary">
          <Link to="/workshops" className="uh-nav__link">
            Workshops
          </Link>
          <a href="#how-it-works" className="uh-nav__link">
            How it works
          </a>
          <Link to="/sign-in" className="uh-nav__link uh-nav__sign-in">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */

function HeroSection({ loadState }: { loadState: LoadState }) {
  return (
    <section
      className="uh-section uh-section--paper"
      aria-labelledby="hero-title"
    >
      <div className="uh-section__inner uh-hero__grid">
        <div className="uh-hero__copy">
          <h1 id="hero-title" className="uh-hero__title">
            Find your next campus workshop.
          </h1>
          <p className="uh-hero__lede">
            UniHub brings every upcoming workshop into one place — discover
            sessions, check the schedule, register for a spot, and check in with
            a QR code.
          </p>
          <div className="uh-hero__cta-row">
            <Link to="/workshops" className="uh-btn">
              Browse workshops
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <a href="#how-it-works" className="uh-hero__secondary">
              How it works
            </a>
          </div>
        </div>

        <HeroCollage loadState={loadState} />
      </div>
    </section>
  );
}

function HeroCollage({ loadState }: { loadState: LoadState }) {
  const stripDays = useMemo(() => buildCalendarStrip(), []);
  const heroCard = loadState.status === 'success' ? loadState.workshop : null;
  return (
    <div className="uh-collage">
      {/* Calendar strip */}
      <div className="uh-collage__strip" aria-hidden="true">
        {stripDays.map((d) => (
          <div
            key={d.key}
            className={`uh-collage__strip-day${d.today ? ' is-today' : ''}`}
          >
            <span className="uh-collage__strip-dow">{d.dow}</span>
            <span className="uh-collage__strip-num">{d.num}</span>
          </div>
        ))}
      </div>

      {/* Prominent card from API or fallback */}
      {loadState.status === 'loading' && (
        <div className="uh-collage__card uh-skeleton uh-skeleton-card" />
      )}
      {heroCard && (
        <div className="uh-collage__card">
          <LandingWorkshopCard workshop={heroCard} />
        </div>
      )}
      {loadState.status === 'success' && !heroCard && (
        <div className="uh-collage__card uh-card" role="status">
          No upcoming workshops are published yet.
        </div>
      )}
      {loadState.status === 'error' && (
        <div className="uh-collage__card uh-card">
          <span className="uh-card__category">Illustrative</span>
          <h2 className="uh-card__title">
            Design Sprints for Student Projects
          </h2>
          <div className="uh-card__meta">
            <span className="uh-card__meta-item">
              <CalendarDays size={15} aria-hidden="true" /> This week
            </span>
            <span className="uh-card__meta-item">
              <MapPin size={15} aria-hidden="true" /> Room 204
            </span>
          </div>
          <div className="uh-card__foot">
            <span className="uh-card__price">Free</span>
            <span className="uh-card__avail">7 spots left</span>
          </div>
        </div>
      )}

      {/* Room label */}
      {heroCard?.room && (
        <div className="uh-collage__room" aria-hidden="true">
          <MapPin size={14} aria-hidden="true" />
          {heroCard.room}
        </div>
      )}

      {/* Check-in ticket motif */}
      <div className="uh-collage__ticket" aria-hidden="true">
        <div className="uh-collage__ticket-qr" />
        <div className="uh-collage__ticket-text">
          <span className="uh-collage__ticket-label">Check-in</span>
          <span className="uh-collage__ticket-title">
            {heroCard ? heroCard.title : 'Show your QR at the door'}
          </span>
        </div>
      </div>
    </div>
  );
}

function LandingWorkshopCard({ workshop }: { workshop: WorkshopApiDto }) {
  const remaining =
    workshop.remainingSeats ??
    Math.max(0, workshop.capacity - workshop.registeredCount);
  const full = workshop.isSoldOut || remaining === 0;
  const price = Number(workshop.price);
  return (
    <Link to={`/workshops/${workshop.id}`} className="uh-card uh-card--landing">
      <span className="uh-card__category">Upcoming workshop</span>
      <h2 className="uh-card__title">{workshop.title}</h2>
      <div className="uh-card__meta">
        <span className="uh-card__meta-item">
          <CalendarDays size={15} aria-hidden="true" />
          <time dateTime={workshop.startTime}>
            {shortDate.format(new Date(workshop.startTime))}
          </time>
        </span>
        {workshop.room && (
          <span className="uh-card__meta-item">
            <MapPin size={15} aria-hidden="true" /> {workshop.room}
          </span>
        )}
      </div>
      <div className="uh-card__foot">
        <span className="uh-card__price">
          {price === 0 ? 'Free' : priceLabel.format(price)}
        </span>
        <span className={`uh-card__avail${full ? ' is-full' : ''}`}>
          {full
            ? 'Full'
            : `${remaining} ${remaining === 1 ? 'spot' : 'spots'} left`}
        </span>
      </div>
    </Link>
  );
}

function buildCalendarStrip() {
  const fmtDow = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const fmtNum = new Intl.DateTimeFormat('en-US', { day: 'numeric' });
  const today = new Date();
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + i);
    return {
      key: d.toISOString(),
      dow: fmtDow.format(d),
      num: fmtNum.format(d),
      today: i === 0,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* How it works                                                               */

const HOWTO_STEPS = [
  {
    title: 'Find a workshop',
    desc: 'Browse by category, date, or room. Every listing shows the real price and how many spots remain.',
  },
  {
    title: 'Check the schedule',
    desc: 'See the date, time, and room before you commit. Add sessions to your personal schedule.',
  },
  {
    title: 'Register for a spot',
    desc: 'One tap secures your place. Free workshops register instantly; paid sessions use a simple checkout.',
  },
  {
    title: 'Show your QR code',
    desc: 'Your registration generates a QR ticket. Show it at the door to check in — no extra app to install.',
  },
];

function useRevealRef<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-visible');
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="uh-section uh-section--paper"
      aria-labelledby="howto-title"
    >
      <div className="uh-section__inner">
        <p className="uh-eyebrow">How it works</p>
        <h2 id="howto-title" className="uh-section__title">
          From finding a workshop to checking in
        </h2>
        <div className="uh-howto__grid">
          <div className="uh-reveal" ref={useRevealRef()}>
            <TicketCenterpiece />
          </div>
          <ol className="uh-steps">
            {HOWTO_STEPS.map((step, i) => (
              <HowToStep key={step.title} step={step} index={i} />
            ))}
          </ol>
        </div>

        <div
          className="uh-howto__fragments uh-reveal"
          ref={useRevealRef()}
          aria-hidden="true"
        >
          <span className="uh-frag uh-frag--cal">
            <CalendarDays size={14} /> Mar 8 — Sat
          </span>
          <span className="uh-frag uh-frag--pin">
            <MapPin size={14} /> Room 204, Innovation Hub
          </span>
          <span className="uh-frag uh-frag--reg">
            <Ticket size={14} /> Registered
          </span>
          <span className="uh-frag uh-frag--qr">
            <QrCode size={14} /> Check-in ready
          </span>
        </div>

        <Link
          to="/schedule"
          className="uh-btn uh-btn--ghost uh-howto__schedule-link"
        >
          Open My Schedule
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function HowToStep({
  step,
  index,
}: {
  step: { title: string; desc: string };
  index: number;
}) {
  const ref = useRevealRef<HTMLLIElement>();
  return (
    <li
      ref={ref}
      className="uh-step uh-reveal"
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <span className="uh-step__num" aria-hidden="true" />
      <div>
        <h3 className="uh-step__title">{step.title}</h3>
        <p className="uh-step__desc">{step.desc}</p>
      </div>
    </li>
  );
}

function TicketCenterpiece() {
  const start = new Date();
  start.setDate(start.getDate() + 3);
  start.setHours(14, 0, 0, 0);
  const end = new Date(start);
  end.setHours(17);
  return (
    <div className="uh-ticket">
      <div className="uh-ticket__head">
        <div>
          <span className="uh-ticket__label">Registration ticket</span>
        </div>
        <Clock size={18} aria-hidden="true" />
      </div>
      <p className="uh-ticket__name">Design Sprints for Student Projects</p>
      <p className="uh-ticket__meta">
        {shortDate.format(start)} · {shortTime.format(start)} -{' '}
        {shortTime.format(end)}
      </p>
      <div className="uh-ticket__body">
        <div className="uh-ticket__qr" />
        <div className="uh-ticket__info">
          <span className="uh-ticket__info-label">Room</span>
          <span className="uh-ticket__info-value">
            Room 204, Innovation Hub
          </span>
          <span
            className="uh-ticket__info-label"
            style={{ marginTop: '0.4rem' }}
          >
            Status
          </span>
          <span className="uh-ticket__info-value">Check-in ready</span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Feedback                                                                   */

function FeedbackSection() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      className="uh-section uh-section--green"
      aria-labelledby="feedback-title"
    >
      <div className="uh-section__inner">
        <div className="uh-feedback__grid">
          <div className="uh-feedback__static">
            <p className="uh-eyebrow">Student feedback</p>
            <h2 id="feedback-title" className="uh-section__title">
              What students say after a session
            </h2>
            <p className="uh-section__lede">
              Real quotes from students who registered and checked in through
              UniHub.
            </p>

            {REAL_REVIEWS.length > 0 ? (
              <div className="uh-feedback__featured">
                <p className="uh-feedback__quote">
                  &ldquo;{REAL_REVIEWS[0].quote}&rdquo;
                </p>
                <p className="uh-feedback__author">{REAL_REVIEWS[0].name}</p>
              </div>
            ) : (
              <div className="uh-feedback__featured">
                <p className="uh-feedback__quote">No reviews published yet.</p>
                <p className="uh-feedback__author">
                  Feedback appears here after students check in.
                </p>
              </div>
            )}

            <FeedbackControls
              paused={paused}
              togglePause={() => setPaused((value) => !value)}
            />
          </div>

          <FeedbackRails paused={paused} />
        </div>
      </div>
    </section>
  );
}

function FeedbackControls({
  paused,
  togglePause,
}: {
  paused: boolean;
  togglePause: () => void;
}) {
  const [showAll, setShowAll] = useState(false);

  return (
    <div className="uh-feedback__controls">
      <button
        type="button"
        className="uh-disclosure__btn uh-feedback__pause"
        onClick={togglePause}
        aria-pressed={paused}
      >
        {paused ? (
          <>
            <Play size={15} aria-hidden="true" /> Resume motion
          </>
        ) : (
          <>
            <Pause size={15} aria-hidden="true" /> Pause motion
          </>
        )}
      </button>

      {REAL_REVIEWS.length > 0 && (
        <div className="uh-disclosure">
          <button
            type="button"
            className="uh-disclosure__btn"
            aria-expanded={showAll}
            onClick={() => setShowAll((s) => !s)}
          >
            Read all feedback
            <ChevronDown
              size={15}
              aria-hidden="true"
              style={{
                transform: showAll ? 'rotate(180deg)' : 'none',
                transition: 'transform 160ms',
              }}
            />
          </button>
          {showAll && (
            <ul className="uh-feedback-list">
              {REAL_REVIEWS.map((r, i) => (
                <li key={i}>
                  &ldquo;{r.quote}&rdquo;
                  <span>{r.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function FeedbackRails({ paused }: { paused: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);

  // Pause when offscreen.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const isPaused = paused || hovered || !visible;

  const railItems = REAL_REVIEWS.length > 0 ? REAL_REVIEWS : [];

  // Preview tiles when no reviews.
  const tiles = REAL_REVIEWS.length === 0 ? PREVIEW_TILES : [];

  if (railItems.length === 0 && tiles.length === 0) {
    return null;
  }

  // Build duplicated groups for seamless loop.
  const group = tiles.length > 0 ? tiles : railItems;
  const doubled = [...group, ...group];

  return (
    <div
      ref={trackRef}
      className={`uh-rails${isPaused ? ' is-paused' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="uh-rail uh-rail--up">
        <div className="uh-rail__track">
          {doubled.map((item, i) => (
            <div key={i} className="uh-review-card">
              <div className="uh-review-card__bob">
                {'title' in item ? (
                  <>
                    <span className="uh-preview-tile__label">{item.label}</span>
                    <span className="uh-preview-tile__title">{item.title}</span>
                    <span className="uh-preview-tile__desc">{item.desc}</span>
                  </>
                ) : (
                  <>
                    <p className="uh-review-card__text">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <p className="uh-review-card__author">{item.name}</p>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="uh-rail uh-rail--down">
        <div className="uh-rail__track">
          {doubled.map((item, i) => (
            <div key={i} className="uh-review-card">
              <div className="uh-review-card__bob">
                {'title' in item ? (
                  <>
                    <span className="uh-preview-tile__label">{item.label}</span>
                    <span className="uh-preview-tile__title">{item.title}</span>
                    <span className="uh-preview-tile__desc">{item.desc}</span>
                  </>
                ) : (
                  <>
                    <p className="uh-review-card__text">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <p className="uh-review-card__author">{item.name}</p>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Closing CTA                                                                */

function ClosingSection() {
  return (
    <section
      className="uh-section uh-section--gray"
      aria-labelledby="closing-title"
    >
      <div className="uh-section__inner uh-closing__grid">
        <div>
          <p className="uh-eyebrow">Get started</p>
          <h2 id="closing-title" className="uh-closing__title">
            Find a workshop worth making time for.
          </h2>
          <p className="uh-closing__lede">
            Browse what&rsquo;s coming up on campus this week and lock in your
            spot in minutes.
          </p>
          <Link to="/workshops" className="uh-btn">
            Browse workshops
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="uh-closing__art" aria-hidden="true">
          <div className="uh-closing__ticket">
            <div className="uh-closing__ticket-qr" />
            <span className="uh-closing__ticket-label">Check-in ticket</span>
            <span className="uh-closing__ticket-title">
              Show your QR at the door
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */

function SiteFooter() {
  return (
    <footer className="uh-footer">
      <div className="uh-footer__inner">
        <Link to="/" className="uh-wordmark">
          <span className="uh-wordmark__dot" aria-hidden="true" />
          UniHub
        </Link>
        <nav className="uh-footer__links" aria-label="Footer">
          <Link to="/workshops" className="uh-footer__link">
            Workshops
          </Link>
          <Link to="/schedule" className="uh-footer__link">
            My Schedule
          </Link>
          <Link to="/sign-in" className="uh-footer__link">
            Sign in
          </Link>
        </nav>
        <p className="uh-footer__copy">
          &copy; {new Date().getFullYear()} UniHub. Campus in motion.
        </p>
      </div>
    </footer>
  );
}
