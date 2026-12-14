import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { KIND_LABELS, shortNameOf } from '../config';
import { usePortal } from '../lib/portal-context';
import { date } from '../lib/format';
import { NATIONAL_URL, SOURCE_CODE_URL } from '../lib/links';

// Local copy (public/qc-media/site/bettergov-logo.webp): the Lovable asset
// URL (/__l5e/...) 404s in dev and on non-Lovable hosts.
const BETTERGOV_LOGO = '/qc-media/site/bettergov-logo.webp';

interface NavChild {
  to: string;
  hash?: string;
  label: string;
}

interface NavItem {
  label: string;
  to?: string;
  hash?: string;
  children?: NavChild[];
}

/** Top-level sections; the long tail lives in dropdowns so the bar stays short. */
const NAV: NavItem[] = [
  {
    label: '2027 projects',
    children: [
      { to: '/', label: 'Project list — NEP vs House bill' },
      { to: '/bicam', label: 'Bicam transparency — live (livestream + approved lines)' },
      { to: '/', hash: '#offices', label: 'Offices and legislative districts' },
      { to: '/nep', label: 'NEP 2027 — as submitted' },
      { to: '/explore', label: 'Explore breakdowns' },
    ],
  },
  { to: '/senate', label: 'Senate 2027' },
  { to: '/infrastructure', label: 'Infrastructure' },
  {
    label: 'Analysis',
    children: [
      { to: '/review', label: 'Review your district’s projects' },
      { to: '/leaderboard', label: 'Leaderboards' },
      { to: '/redflags', label: 'Red flags — check first' },
      { to: '/bills', label: "QC representatives' bills (BatasWatch)" },
      { to: '/citizen-reports', label: 'Citizen reports' },
      { to: '/indicators', label: 'Indicators' },
      { to: '/contractors', label: 'Contractors' },
    ],
  },
  { to: '/gaa', label: 'Budgets 2020–2026' },
  { to: '/hearings', label: 'Hearings' },
  { to: '/letter', label: 'Write a letter' },
  {
    label: 'Reference',
    children: [
      { to: '/about', label: 'About the data' },
      { to: '/learn', label: 'Learn — how to read the budget' },
      { to: '/methodology', label: 'Methodology and sources' },
      { to: '/glossary', label: 'Glossary' },
      { to: '/docs', label: 'Budget API docs' },
      { to: '/disclaimer', label: 'Disclaimer' },
      { to: '/terms', label: 'Terms of use' },
    ],
  },
];

export function Masthead() {
  const { config } = usePortal();
  const { pathname, hash } = useLocation();
  const today = useMemo(
    () => new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }),
    [],
  );
  return (
    <>
    {config.buildYourOwnStrip !== false && (
      // Above the masthead, so it scrolls away; a plain link to the source.
      <a className="build-strip" href={SOURCE_CODE_URL} target="_blank" rel="noopener">
        <span className="build-strip-title">Create your own transparency portal</span>
        <span className="build-strip-url">
          {SOURCE_CODE_URL.replace(/^https:\/\//, '')} <span aria-hidden="true">→</span>
        </span>
      </a>
    )}
    <header className="masthead">
      <div className="masthead-top">
        <div className="page masthead-top-inner">
          <span className="muted" suppressHydrationWarning>{today}</span>
          <span className="masthead-links">
            <a href={NATIONAL_URL} target="_blank" rel="noopener">
              National picture <span aria-hidden="true">↗</span>
            </a>
            <a href="https://betterquezoncity.org/budget" target="_blank" rel="noopener">
              Budget API <span aria-hidden="true">↗</span>
            </a>
            <a href={SOURCE_CODE_URL} target="_blank" rel="noopener">
              Build your own <span aria-hidden="true">↗</span>
            </a>
          </span>
        </div>
      </div>
      <div className="page masthead-main">
        <Link to="/" className="masthead-title">
          {config.logo && <img src={config.logo} alt="" className="masthead-logo" width={102} height={64} />}
          <span>
            <span className="masthead-kicker">
              {KIND_LABELS[config.kind]} <span aria-hidden="true">·</span> Budgets 2020–2027
            </span>
            <span className="masthead-name">{config.name}</span>
          </span>
        </Link>
        <a className="masthead-with" href="https://bettergov.ph" target="_blank" rel="noopener">
          <span className="label">Data from</span>
          <img src={BETTERGOV_LOGO} alt="BetterGov.ph" width="128" height="28" />
        </a>
      </div>
    </header>
      <nav className="subnav" aria-label="Sections">
        <div className="page subnav-inner">
          {NAV.map((n) =>
            n.children ? (
              <NavDropdown
                key={n.label}
                label={n.label}
                childrenItems={n.children}
                pathname={pathname}
                hash={hash}
              />
            ) : (
              <Link
                key={n.label}
                to={n.to!}
                hash={(n.hash ?? '').replace(/^#/, '')}
                className={pathname === n.to ? 'active' : undefined}
                aria-current={pathname === n.to ? 'page' : undefined}
                onClick={() => pathname === n.to && window.scrollTo(0, 0)}
              >
                {n.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </>
  );
}

/** A top-nav dropdown: hover or click opens it; Escape closes and refocuses the button. */
function NavDropdown({
  label,
  childrenItems,
  pathname,
  hash,
}: {
  label: string;
  childrenItems: NavChild[];
  pathname: string;
  hash: string;
}) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [clickOpen, setClickOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const open = hoverOpen || clickOpen;
  const closeAll = () => {
    setHoverOpen(false);
    setClickOpen(false);
  };
  // A click-pinned menu closes on any pointer press outside this dropdown
  // (also prevents two menus staying open when tapping between them).
  useEffect(() => {
    if (!clickOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setClickOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [clickOpen]);
  const bareHash = hash.replace(/^#/, '');
  const isActive = (c: NavChild) => {
    if (pathname !== c.to) return false;
    const want = c.hash?.replace(/^#/, '');
    return want ? bareHash === want : !(c.to === '/' && bareHash === 'offices');
  };
  const anyActive = childrenItems.some(isActive);
  return (
    <div
      ref={wrapRef}
      className="nav-drop"
      onMouseEnter={() => setHoverOpen(true)}
      onMouseLeave={(e) => {
        // Keep the menu while keyboard focus is inside it; blur-out closes it.
        if (!e.currentTarget.contains(document.activeElement)) setHoverOpen(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeAll();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          closeAll();
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={`nav-drop-btn${anyActive ? ' active' : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          // Toggling off must also clear hover state, or a hover-opened menu
          // can never be click-closed while the pointer is over it.
          setHoverOpen(false);
          setClickOpen((v) => !v);
        }}
      >
        {label} <span className="nav-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="nav-menu" role="menu" aria-label={label}>
          {childrenItems.map((c) => (
            <Link
              key={c.label}
              to={c.to}
              hash={(c.hash ?? '').replace(/^#/, '')}
              activeOptions={{ exact: true, includeHash: true, includeSearch: false }}
              role="menuitem"
              onClick={closeAll}
            >
              {c.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Footer() {
  const { config, scope, client } = usePortal();
  const meta = scope.status === 'ready' ? scope.value.meta : null;
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="page footer-grid-b">
        <div className="footer-brand-col">
          <div className="footer-logo-row">
            {config.logo && <img src={config.logo} alt="" className="footer-b-logo" width={102} height={64} />}
            <span className="footer-b-name">
              <span>Better</span>
              <span>
                Quezon City<span className="footer-org">.org</span>
              </span>
            </span>
          </div>
          <p>
            Transparent access to Quezon City&apos;s national budget projects — amounts, source
            documents, and public funds, from official public records.
          </p>
          {meta && <p className="footer-notice">{meta.notice}</p>}
          <div className="footer-socials">
            <a href={SOURCE_CODE_URL} target="_blank" rel="noopener" aria-label="Source code on GitHub">
              <span aria-hidden="true" className="footer-soc-code">&lt;/&gt;</span>
            </a>
            {config.operator.email && (
              <a href={`mailto:${config.operator.email}`} aria-label="Email the maintainer">
                <span aria-hidden="true">✉</span>
              </a>
            )}
            <a href="https://betterquezoncity.org" target="_blank" rel="noopener" aria-label="Better Quezon City main portal">
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <nav aria-label="Quick links">
          <p className="footer-heading-b">Quick Links</p>
          <ul>
            <li><Link to="/bicam">Bicam Transparency (Live)</Link></li>
            <li><Link to="/methodology">Methodology</Link></li>
            <li><Link to="/glossary">Glossary</Link></li>
            <li><Link to="/learn">Learn</Link></li>
            <li><Link to="/explore">Explore</Link></li>
            <li><Link to="/leaderboard">Leaderboards</Link></li>
            <li><Link to="/redflags">Red flags</Link></li>
            <li><Link to="/citizen-reports">Citizen reports</Link></li>
            <li><Link to="/indicators">Indicators</Link></li>
          </ul>
        </nav>
        <nav aria-label="Resources">
          <p className="footer-heading-b">Resources</p>
          <ul>
            <li><Link to="/nep">NEP 2027</Link></li>
            <li><Link to="/contractors">Contractors</Link></li>
            <li><a href={`${client.base}/docs`} target="_blank" rel="noopener">Budget API docs ↗</a></li>
            <li><Link to="/disclaimer">Disclaimer</Link></li>
            <li><Link to="/terms">Terms</Link></li>
            <li><a href="https://betterquezoncity.org" target="_blank" rel="noopener">Main portal ↗</a></li>
            <li><a href={NATIONAL_URL} target="_blank" rel="noopener">Every project, nationwide ↗</a></li>
          </ul>
        </nav>
        <div className="footer-rail">
          <p className="footer-cost">
            Cost to the People of Quezon City = <strong>₱0</strong>
          </p>
          <a className="footer-pill" href="https://betterquezoncity.org/feedback" target="_blank" rel="noopener">
            <span aria-hidden="true">✉</span> Send a correction
          </a>
          <a className="footer-pill" href={SOURCE_CODE_URL} target="_blank" rel="noopener">
            <span aria-hidden="true" className="footer-soc-code">&lt;/&gt;</span> Contribute code with us
          </a>
          <a className="footer-partner" href="https://bettergov.ph" target="_blank" rel="noopener" aria-label="BetterGov.ph portal">
            <img src={BETTERGOV_LOGO} alt="BetterGov.ph" width={128} height={33} />
          </a>
        </div>
      </div>
      <div className="page footer-bottom-b">
        <span>
          © {year} BetterQuezonCity.org · MIT License · Source: NEP FY 2027 and House Bill 10858 via
          the BetterGov.ph Budget API{meta && <> · data built {date(meta.built_at)}</>}
        </span>
        <span>
          Run by{' '}
          {config.operator.url ? (
            <a href={config.operator.url} target="_blank" rel="noopener">{config.operator.name}</a>
          ) : (
            config.operator.name
          )}{' '}
          · <a href={SOURCE_CODE_URL} target="_blank" rel="noopener">Fork this portal ↗</a>
        </span>
      </div>
    </footer>
  );
}

export function PageHead({ eyebrow, title, children }: { eyebrow: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children && <div className="lede">{children}</div>}
    </div>
  );
}
