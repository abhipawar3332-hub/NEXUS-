import Link from 'next/link';
import { BrandMark } from './brand-mark';

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path
        d="M4 10h12m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path
        d="m4.5 10.5 3.3 3.2 7.7-7.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      <path d="m8 6 6 4-6 4V6Z" fill="#081124" />
    </svg>
  );
}

function BrandLockup({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      className={`brand-lockup${footer ? ' brand-lockup-footer' : ''}`}
      href="/"
      aria-label="NEXUS home"
    >
      <BrandMark />
      <span className="brand-lockup-copy">
        <strong>NEXUS</strong>
        <small>AUTOMATE. CONNECT. GROW.</small>
      </span>
    </Link>
  );
}

function DashboardPreview() {
  return (
    <div
      className="preview-frame"
      id="dashboard-preview"
      aria-label="Illustrative NEXUS dashboard preview"
    >
      <div className="preview-topbar">
        <span className="preview-mobile-brand">
          <BrandMark /> NEXUS
        </span>
        <div className="preview-search">
          <span aria-hidden="true">⌕</span>
          <span>Search workflows, templates...</span>
        </div>
        <span className="preview-admin">
          <span className="preview-avatar">A</span> Admin
        </span>
      </div>
      <div className="preview-layout">
        <aside className="preview-sidebar" aria-label="Preview navigation">
          <span className="preview-side-brand">
            <BrandMark /> NEXUS
          </span>
          <span className="preview-nav-item preview-nav-active">
            ⌂ Dashboard
          </span>
          <span className="preview-nav-item">◇ Workflows</span>
          <span className="preview-nav-item">▤ Templates</span>
          <span className="preview-nav-item">↗ Executions</span>
          <span className="preview-nav-item">✉ Enquiries</span>
          <span className="preview-nav-item">⚙ Settings</span>
        </aside>
        <div className="preview-content">
          <div className="preview-title-row">
            <div>
              <span className="preview-kicker">WORKSPACE OVERVIEW</span>
              <h2>Good morning, Alex</h2>
            </div>
            <span className="preview-sample-tag">SAMPLE PREVIEW</span>
          </div>
          <div className="preview-stats">
            <article className="preview-stat">
              <span>Total enquiries</span>
              <strong>248</strong>
              <i className="preview-stat-icon blue">✉</i>
              <small>Illustrative data</small>
            </article>
            <article className="preview-stat">
              <span>Active workflows</span>
              <strong>18</strong>
              <i className="preview-stat-icon violet">◇</i>
              <small>Illustrative data</small>
            </article>
            <article className="preview-stat">
              <span>Executions</span>
              <strong>356</strong>
              <i className="preview-stat-icon cyan">▶</i>
              <small>Illustrative data</small>
            </article>
            <article className="preview-stat">
              <span>Conversion rate</span>
              <strong>32%</strong>
              <i className="preview-stat-icon green">↗</i>
              <small>Illustrative data</small>
            </article>
          </div>
          <section
            className="preview-table-card"
            aria-label="Sample recent enquiries"
          >
            <div className="preview-table-heading">
              <div>
                <h3>Recent enquiries</h3>
                <span>Sample rows · not live customer data</span>
              </div>
              <Link href="/enquire">View all</Link>
            </div>
            <div className="preview-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Destination</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Sample customer</td>
                    <td>Dubai</td>
                    <td>
                      <span className="preview-status status-new">New</span>
                    </td>
                    <td>Today</td>
                  </tr>
                  <tr>
                    <td>Sample customer</td>
                    <td>Bali</td>
                    <td>
                      <span className="preview-status status-contacted">
                        Contacted
                      </span>
                    </td>
                    <td>Yesterday</td>
                  </tr>
                  <tr>
                    <td>Sample customer</td>
                    <td>Singapore</td>
                    <td>
                      <span className="preview-status status-converted">
                        Converted
                      </span>
                    </td>
                    <td>12 Oct</td>
                  </tr>
                  <tr>
                    <td>Sample customer</td>
                    <td>Europe</td>
                    <td>
                      <span className="preview-status status-new">New</span>
                    </td>
                    <td>11 Oct</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
      <div className="preview-disclaimer">
        Illustrative interface and sample data — not live workspace statistics.
      </div>
    </div>
  );
}

const features = [
  {
    id: 'smart-workflows',
    icon: 'ϟ',
    color: 'purple',
    title: 'Smart Workflows',
    description:
      'Automate enquiries, follow-ups and customer communication with easy drag-and-drop tools.',
  },
  {
    id: 'lead-management',
    icon: '♧',
    color: 'blue',
    title: 'Lead Management',
    description:
      'Capture and manage travel enquiries in one place with organized, actionable records.',
  },
  {
    id: 'integrations',
    icon: '▥',
    color: 'green',
    title: 'Powerful Integrations',
    description:
      'Bring your business operations together with controlled, reliable automation steps.',
  },
  {
    id: 'templates',
    icon: '⚙',
    color: 'orange',
    title: 'Templates Library',
    description:
      'Start quickly with editable workflow templates for travel enquiries and follow-up.',
  },
];

export default function Home() {
  return (
    <main className="nexus-landing">
      <header className="landing-header">
        <BrandLockup />
        <nav className="landing-nav" aria-label="Main navigation">
          <a className="landing-nav-active" href="#home">
            Home
          </a>
          <a href="#features">Features</a>
          <Link href="/app/templates">Templates</Link>
          <a href="#pricing">Pricing</a>
          <Link href="/enquire">Contact</Link>
        </nav>
        <div className="landing-header-actions">
          <Link className="landing-login" href="/login">
            Login
          </Link>
          <Link className="landing-get-started" href="/register">
            Get Started
          </Link>
        </div>
      </header>

      <section className="landing-hero" id="home">
        <div className="hero-copy">
          <span className="hero-badge">
            <span aria-hidden="true">ϟ</span> AI-POWERED WORKFLOW AUTOMATION
          </span>
          <h1>
            Automate Your
            <br />
            <span>Travel Business</span>
            <br />
            with <span>NEXUS</span>
          </h1>
          <p className="hero-description">
            Build powerful workflows, capture enquiries, manage customers and
            grow your travel business — all in one intelligent platform.
          </p>
          <div className="landing-hero-actions">
            <Link className="landing-primary-button" href="/register">
              Get Started Free <ArrowIcon />
            </Link>
            <a className="landing-secondary-button" href="#dashboard-preview">
              <PlayIcon /> Watch Demo
            </a>
          </div>
          <ul className="hero-trust-list">
            <li>
              <CheckIcon /> No Credit Card Required
            </li>
            <li>
              <CheckIcon /> Easy Setup
            </li>
            <li>
              <CheckIcon /> Built for Travel Businesses
            </li>
          </ul>
        </div>
        <div className="hero-preview-wrap">
          <span className="hero-orbit hero-orbit-one" />
          <span className="hero-orbit hero-orbit-two" />
          <DashboardPreview />
        </div>
      </section>

      <section className="landing-features" id="features">
        <div className="feature-grid">
          {features.map((feature) => (
            <article
              className="landing-feature-card"
              id={feature.id}
              key={feature.id}
            >
              <span className={`feature-icon feature-icon-${feature.color}`}>
                {feature.icon}
              </span>
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
              {feature.id === 'templates' && (
                <Link className="feature-card-link" href="/app/templates">
                  Explore templates <ArrowIcon />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="landing-pricing" id="pricing">
        <div>
          <span className="hero-badge">A SIMPLE PLACE TO START</span>
          <h2>Build your first workflow with NEXUS.</h2>
          <p>
            Create an account to explore the workspace and start shaping your
            travel workflows.
          </p>
        </div>
        <Link className="landing-primary-button" href="/register">
          Get Started Free <ArrowIcon />
        </Link>
      </section>

      <footer className="landing-footer">
        <div className="footer-brand-column">
          <BrandLockup footer />
          <p>Thoughtful automation for travel businesses.</p>
          <span className="developer-credit">
            Developed by ABHISHEK DIGARSE
          </span>
        </div>
        <nav className="footer-link-column" aria-label="Product links">
          <h2>Product</h2>
          <a href="#features">Features</a>
          <Link href="/app/templates">Templates</Link>
          <a href="#pricing">Pricing</a>
        </nav>
        <nav className="footer-link-column" aria-label="Company links">
          <h2>Company</h2>
          <Link href="/enquire">About Us</Link>
          <Link href="/enquire">Contact</Link>
          <Link href="/enquire">Privacy Policy</Link>
        </nav>
        <div className="footer-link-column footer-social">
          <h2>Follow Us</h2>
          <div className="social-links">
            <a href="https://www.linkedin.com/" aria-label="LinkedIn">
              in
            </a>
            <a href="https://www.instagram.com/" aria-label="Instagram">
              ◎
            </a>
            <a href="https://www.youtube.com/" aria-label="YouTube">
              ▶
            </a>
            <a href="https://www.facebook.com/" aria-label="Facebook">
              f
            </a>
          </div>
        </div>
        <span className="footer-copyright">© NEXUS</span>
      </footer>
    </main>
  );
}
