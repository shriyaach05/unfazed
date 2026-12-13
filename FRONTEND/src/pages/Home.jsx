import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/api';
import { DEMO } from '../config/demo';
import { SERVICES, CONCERNS, TRUST, FAQS } from '../data/homeContent';
import PublicLayout from '../components/layout/PublicLayout';
import Reveal from '../components/common/Reveal';
import Orb from '../components/common/Orb';
import Icon from '../components/common/Icon';

const STEPS = [
  { icon: 'calendar', title: 'Pick a time', text: "Open your therapist's link and choose a slot. Times appear in your own timezone, and you pay at booking if there's a fee. No account needed." },
  { icon: 'file', title: 'Share what matters', text: 'A short intake form and consent, filled in before the first session, so the hour itself is for you.' },
  { icon: 'message', title: 'Stay connected', text: 'A private link shows your upcoming sessions and any notes your therapist shares, with chat when you need it.' },
];

// Same wording rules as the Plans page, so the two never disagree.
const describe = (f) =>
  [
    f.activeClients === null ? 'Unlimited active clients' : `Up to ${f.activeClients} active clients`,
    f.noteTemplates && 'SOAP and DAP note templates',
    f.analyticsMonths === null ? 'Unlimited analytics history' : `${f.analyticsMonths} month(s) of analytics`,
    f.noShowAnalytics && 'No-show analytics',
  ].filter(Boolean);

export default function Home() {
  const [tiers, setTiers] = useState([]);
  const [featured, setFeatured] = useState(null);

  useEffect(() => {
    apiGet('/subscription/tiers').then(setTiers).catch(() => {});
    if (DEMO.show) apiGet(`/therapists/${DEMO.slug}`).then(setFeatured).catch(() => {});
  }, []);

  return (
    <PublicLayout links>
      <section className="wrap hero2">
        <div className="hero2-copy">
          <h1>A calmer way to book, and run, therapy.</h1>
          <p className="lede">
            Therapists get a booking page, payments, session notes and chat in one place. Clients pick a time and show up, with no accounts and no back-and-forth.
          </p>
          <div className="hero2-cta">
            <Link to="/register" className="btn btn-lg">Create your practice page <Icon name="arrow-right" size={18} /></Link>
            <Link to="/login" className="btn btn-lg btn-ghost">Log in</Link>
          </div>
          <p className="hero2-note">Looking for your therapist? Use the booking link they sent you.</p>
        </div>

        <div className="hero2-art" aria-hidden="true">
          <span className="pebble pebble-a" />
          <span className="pebble pebble-b" />
          <Orb />
          <div className="mock-toast">
            <span className="tick"><Icon name="check" size={14} /></span> Intake form received
          </div>
          <div className="mock">
            <div className="mock-title"><span className="avatar">AS</span> Choose a time</div>
            <div className="chips">
              <span className="chip">Tue</span>
              <span className="chip active">Wed</span>
              <span className="chip">Thu</span>
              <span className="chip">Fri</span>
            </div>
            <div className="chips">
              <span className="chip">10:00 am</span>
              <span className="chip">11:30 am</span>
              <span className="chip active">4:30 pm</span>
            </div>
            <span className="btn">Confirm 4:30 pm</span>
          </div>
        </div>
      </section>

      <section className="sec wrap" id="services">
        <div className="services">
          <Reveal className="services-intro">
            <h2>Support for the things that weigh on you</h2>
            <p>Whatever brings you here, you can book a session with a therapist who works with it, at a time that suits you.</p>
            <Link to={DEMO.show ? `/${DEMO.slug}` : '/login'} className="btn btn-quiet">
              {DEMO.show ? "See a therapist's page" : 'Log in'} <Icon name="arrow-right" size={18} />
            </Link>
          </Reveal>
          <div className="service-list">
            {SERVICES.map((s, i) => (
              <Reveal key={s.title} className="service" delay={(i % 2) * 90}>
                <span className="service-icon"><Icon name={s.icon} size={22} /></span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal className="concerns">
          <h3>Things people bring to therapy</h3>
          <div className="tags">{CONCERNS.map((c) => <span key={c} className="tag">{c}</span>)}</div>
        </Reveal>
      </section>

      <section className="sec wrap" id="how">
        <div className="sec-head">
          <h2>What a session looks like for your clients</h2>
          <p>Three steps, none of them involving a password.</p>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} className="step" delay={i * 140}>
              <div className="step-mark"><Icon name={s.icon} size={26} /></div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {featured && (
        <section className="sec wrap" id="therapist">
          <div className="sec-head">
            <h2>Meet a therapist</h2>
            <p>Every therapist has a public page like this one, with a booking link they can share.</p>
          </div>
          <Reveal className="feature">
            <span className="pro-avatar" aria-hidden="true">{featured.name.replace(/^(dr\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('')}</span>
            <div className="feature-body">
              <h3>{featured.name}</h3>
              <p className="feature-bio">{featured.bio}</p>
              <div className="tags" style={{ marginBottom: 20 }}>
                {featured.specializations.map((x) => <span key={x} className="tag">{x}</span>)}
              </div>
              <div className="row">
                <Link to={`/${featured.slug}`} className="btn btn-ghost">View profile</Link>
                <Link to={`/${featured.slug}/book`} className="btn">Book a session <Icon name="arrow-right" size={18} /></Link>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      <section className="sec wrap" id="trust">
        <div className="trust">
          {TRUST.map((t, i) => (
            <Reveal key={t.title} delay={i * 110}>
              <Icon name={t.icon} size={26} className="trust-icon" />
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="sec wrap" id="therapists">
        <div className="sec-head">
          <h2>Your whole practice, in one quiet place</h2>
          <p>Everything between a client finding your link and a session being done and written up.</p>
        </div>
        <div className="tiles">
          <Reveal className="tile t-wide t-peach">
            <div>
              <h3>Scheduling that respects your week</h3>
              <p>Set weekly hours once, add days off, and choose session length and buffer. Clients only see times that are genuinely free, and double bookings are blocked.</p>
            </div>
            <div className="tile-visual week" aria-hidden="true">
              {[['M', 78], ['T', 100], ['W', 64], ['T', 100], ['F', 52], ['S', 24, true], ['S', 24, true]].map(([d, h, off], i) => (
                <div key={i} className={off ? 'off' : ''}><i style={{ height: `${h}%` }} />{d}</div>
              ))}
            </div>
          </Reveal>
          <Reveal className="tile t-small t-white" delay={100}>
            <div>
              <h3>Payments and invoices</h3>
              <p>Take payment when a session is booked, sell session packages, and send PDF invoices.</p>
            </div>
            <div className="tile-visual invoice" aria-hidden="true">
              <div><span>Session</span><span>₹1,500.00</span></div>
              <div><span>GST</span><span>₹270.00</span></div>
              <div><span>Total</span><span>₹1,770.00</span></div>
            </div>
          </Reveal>
          <Reveal className="tile t-small t-mint">
            <div>
              <h3>Notes, your way</h3>
              <p>Freeform, SOAP or DAP. Keep a note private, or share it with the client.</p>
            </div>
            <div className="tile-visual soap" aria-hidden="true">
              {['S', 'O', 'A', 'P'].map((l) => <div key={l}><b>{l}</b><span /></div>)}
            </div>
          </Reveal>
          <Reveal className="tile t-small t-brand" delay={100}>
            <div>
              <h3>Chat with read receipts</h3>
              <p>A private thread with each client, live while you're both online.</p>
            </div>
            <div className="tile-visual mini-chat" aria-hidden="true">
              <span>Can we move Thursday?</span>
              <span className="me">Of course. 5 pm works.</span>
            </div>
          </Reveal>
          <Reveal className="tile t-small t-paper" delay={200}>
            <div>
              <h3>Numbers that make sense</h3>
              <p>Revenue, active clients and no-show rate, by month.</p>
            </div>
            <div className="tile-visual mini-bars" aria-hidden="true">
              {[34, 48, 42, 60, 74, 100].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
            </div>
          </Reveal>
        </div>
      </section>

      {tiers.length > 0 && (
        <section className="sec wrap" id="plans">
          <div className="sec-head">
            <h2>Start free, grow when you need to</h2>
            <p>Switch plans any time. Nothing is deleted if you move down.</p>
          </div>
          <div className="plan-grid">
            {tiers.map((t, i) => (
              <Reveal key={t._id || t.key} className="plan" delay={i * 110}>
                <h2>{t.name}</h2>
                <div className="price">
                  ₹{t.monthlyPricePaise / 100}<small> / month</small>
                </div>
                <ul className="ticks">{describe(t.features).map((line) => <li key={line}>{line}</li>)}</ul>
                <div className="plan-cta">
                  <Link to="/register" className={`btn btn-block ${t.monthlyPricePaise ? 'btn-quiet' : ''}`}>
                    {t.monthlyPricePaise ? `Start with ${t.name}` : 'Start for free'}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="sec wrap" id="faq">
        <div className="faq-wrap">
          <div className="sec-head" style={{ marginBottom: 0 }}>
            <h2>Questions, answered</h2>
            <p>Can't find what you need? Your therapist can help with anything about your own sessions.</p>
          </div>
          <div className="faq">
            {FAQS.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<Icon name="chevron" size={20} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 'clamp(24px, 4vw, 56px)' }}>
        <Reveal className="closer">
          <Orb />
          <div className="closer-in">
            <h2>Ready when you are.</h2>
            <p>Set up your practice page in a few minutes. Your clients get a link, and you get your evenings back.</p>
            <Link to="/register" className="btn btn-lg btn-light">Create your practice page <Icon name="arrow-right" size={18} /></Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  );
}
