import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  QrCode,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchWorkshops, type WorkshopApiDto } from '../lib/unihubApi.ts';
import './landing-page.css';

type LoadState =
  | { status: 'loading' | 'error' | 'empty' }
  | { status: 'ready'; workshop: WorkshopApiDto };

const dateLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const priceLabel = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

const LandingPage = () => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'UniHub Workshop | Campus workshops';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    let current = true;
    const load = async () => {
      try {
        const result = await fetchWorkshops({
          status: 'published',
          startFrom: new Date().toISOString(),
          pageSize: 1,
        });
        if (!current) return;
        if (!result.ok || !Array.isArray(result.data)) {
          setState({ status: 'error' });
          return;
        }
        const [workshop] = result.data;
        setState(
          workshop ? { status: 'ready', workshop } : { status: 'empty' },
        );
      } catch {
        if (current) setState({ status: 'error' });
      }
    };
    void load();
    return () => {
      current = false;
    };
  }, []);

  return (
    <div className="unihub-landing" id="landing-top">
      <a href="#landing-main" className="uh-skip">
        Skip to content
      </a>
      <SiteHeader />
      <main id="landing-main" tabIndex={-1}>
        <section
          className="uh-section uh-section--paper uh-hero"
          aria-labelledby="hero-title"
        >
          <div className="uh-section__inner uh-hero__grid">
            <div className="uh-hero__copy">
              <h1 id="hero-title" className="uh-hero__title">
                Find your next campus workshop.
              </h1>
              <p className="uh-hero__lede">
                Find upcoming sessions, check the schedule, register for a spot,
                and check in with a QR code.
              </p>
              <div className="uh-hero__cta-row">
                <Link to="/workshops" className="uh-btn">
                  Browse workshops <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="uh-hero__secondary">
                  How it works
                </a>
              </div>
            </div>
            <HeroCollage state={state} />
          </div>
        </section>
        <HowItWorksSection />
        <ProductPreview />
        <ClosingSection />
      </main>
    </div>
  );
};

export default LandingPage;

function SiteHeader() {
  return (
    <header className="uh-header">
      <div className="uh-header__inner">
        <a href="#landing-top" className="uh-wordmark">
          <span className="uh-wordmark__dot" aria-hidden="true" />
          UniHub
        </a>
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

function HeroCollage({ state }: { state: LoadState }) {
  const [days] = useState(buildCalendarStrip);
  const workshop = state.status === 'ready' ? state.workshop : null;
  return (
    <div className="uh-collage">
      <div className="uh-collage__strip" aria-hidden="true">
        {days.map((day) => (
          <div
            key={day.key}
            className={`uh-collage__strip-day${day.today ? ' is-today' : ''}`}
          >
            <span className="uh-collage__strip-dow">{day.dow}</span>
            <span className="uh-collage__strip-num">{day.num}</span>
          </div>
        ))}
      </div>
      <div className="uh-collage__card">
        {workshop ? (
          <LandingWorkshopCard workshop={workshop} />
        ) : state.status === 'error' ? (
          <article className="uh-card">
            <span className="uh-card__category">Sample workshop</span>
            <h2 className="uh-card__title">
              Design Sprints for Student Projects
            </h2>
            <div className="uh-card__meta">
              <span className="uh-card__meta-item">
                <MapPin size={15} aria-hidden="true" /> Room 204, Innovation Hub
              </span>
            </div>
          </article>
        ) : (
          <div
            className={`uh-status${state.status === 'loading' ? ' uh-skeleton' : ''}`}
          >
            <p role="status">
              {state.status === 'loading'
                ? 'Loading upcoming workshops…'
                : 'No upcoming workshops are published yet.'}
            </p>
          </div>
        )}
      </div>
      {workshop?.room && (
        <div className="uh-collage__room" aria-hidden="true">
          <MapPin size={14} />
          {workshop.room}
        </div>
      )}
      <div className="uh-collage__ticket" aria-hidden="true">
        <QrCode className="uh-collage__ticket-qr" aria-hidden="true" />
        <div className="uh-collage__ticket-text">
          <span className="uh-collage__ticket-label">Check-in</span>
          <span className="uh-collage__ticket-title">
            {workshop?.title ?? 'Show your QR at the door'}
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
    <Link to={`/workshops/${workshop.id}`} className="uh-card">
      <span className="uh-card__category">Upcoming workshop</span>
      <h2 className="uh-card__title">{workshop.title}</h2>
      <div className="uh-card__meta">
        <span className="uh-card__meta-item">
          <CalendarDays size={15} aria-hidden="true" />
          <time dateTime={workshop.startTime}>
            {dateLabel.format(Date.parse(workshop.startTime))}
          </time>
        </span>
        {workshop.room && (
          <span className="uh-card__meta-item">
            <MapPin size={15} aria-hidden="true" />
            {workshop.room}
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

const HOWTO_STEPS = [
  {
    title: 'Find a workshop',
    desc: 'Browse upcoming sessions and see the price and available spots.',
  },
  {
    title: 'Check the schedule',
    desc: 'See the date, time, and room before you register.',
  },
  {
    title: 'Register for a spot',
    desc: 'Register for free sessions or complete checkout for paid ones.',
  },
  {
    title: 'Show your QR code',
    desc: 'Your registration generates a QR ticket. Show it at the door to check in.',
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
            <CalendarDays size={14} /> Sat, Mar 8
          </span>
          <span className="uh-frag uh-frag--pin">
            <MapPin size={14} /> Room 204, Innovation Hub
          </span>
          <span className="uh-frag uh-frag--reg">
            <Ticket size={14} /> Registered
          </span>
          <span className="uh-frag uh-frag--qr">
            <QrCode size={14} aria-hidden="true" /> Check-in ready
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
  return (
    <div className="uh-ticket">
      <div className="uh-ticket__head">
        <div>
          <span className="uh-ticket__label">Sample registration ticket</span>
        </div>
        <Clock size={18} aria-hidden="true" />
      </div>
      <p className="uh-ticket__name">Design Sprints for Student Projects</p>
      <p className="uh-ticket__meta">Sat, Mar 8 · 2:00 PM to 5:00 PM</p>
      <div className="uh-ticket__body">
        <QrCode className="uh-ticket__qr" aria-hidden="true" />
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

const previewTiles = [
  ['Workshop schedule', 'See when and where each session takes place.'],
  ['Registration ticket', 'Find your confirmed registration in My Schedule.'],
  ['QR check-in', 'Show your ticket at the door.'],
];

function ProductPreview() {
  const rails = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);

  useEffect(() => {
    if (!rails.current || typeof IntersectionObserver === 'undefined') return;
    const motion = window.matchMedia(
      '(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    const syncMotion = () => setCanAnimate(motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
    });
    observer.observe(rails.current);
    return () => {
      motion.removeEventListener('change', syncMotion);
      observer.disconnect();
    };
  }, []);

  return (
    <section
      className="uh-section uh-section--green"
      aria-label="Product preview"
    >
      <div
        className={`uh-rails${canAnimate && inView && !paused ? ' is-playing' : ''}`}
        ref={rails}
        role="group"
        aria-label="Product preview cards"
        aria-description={
          canAnimate
            ? 'Press Space to pause or resume scrolling cards.'
            : undefined
        }
        tabIndex={canAnimate ? 0 : undefined}
        onKeyDown={(event) => {
          if (!canAnimate || event.key !== ' ') return;
          event.preventDefault();
          if (!event.repeat) setPaused((value) => !value);
        }}
      >
        {previewTiles.map(([columnTitle], column) => (
          <div
            className="uh-rail"
            key={columnTitle}
            aria-hidden={column > 0 || undefined}
          >
            <div className="uh-rail__track">
              {[false, true].map((copy) => (
                <div
                  className="uh-rail__group"
                  key={String(copy)}
                  aria-hidden={copy || undefined}
                >
                  {[...previewTiles, ...previewTiles].map((_, index) => {
                    const [title, desc] =
                      previewTiles[(index + column) % previewTiles.length];
                    return (
                      <div
                        className="uh-review-card"
                        key={index}
                        aria-hidden={index >= previewTiles.length || undefined}
                      >
                        <span className="uh-preview-tile__label">
                          Product preview
                        </span>
                        <p className="uh-preview-tile__title">{title}</p>
                        <p className="uh-preview-tile__desc">{desc}</p>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ClosingSection() {
  return (
    <section
      className="uh-section uh-section--gray"
      aria-labelledby="closing-title"
    >
      <div className="uh-section__inner uh-closing__grid">
        <div>
          <h2 id="closing-title" className="uh-closing__title">
            Find a workshop worth making time for.
          </h2>
          <p className="uh-closing__lede">
            See what&rsquo;s coming up on campus and register for a session that
            fits.
          </p>
          <Link to="/workshops" className="uh-btn">
            Browse workshops
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="uh-closing__art" aria-hidden="true">
          <div className="uh-closing__ticket">
            <QrCode className="uh-closing__ticket-qr" aria-hidden="true" />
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
