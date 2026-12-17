import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUp, BookMarked, Quote, Search as SearchIcon } from 'lucide-react';
import Icon from '../components/Icon';
import SearchBar from '../components/SearchBar';
import RecordCard from '../components/RecordCard';
import { recentRecords, repositoryStats } from '../lib/api';
import { SUBFIELDS } from '../lib/format';
import useTitle from './useTitle';

const POPULAR = ['Ego depletion', 'Priming', 'Growth mindset', 'Working memory training', 'Bilingualism'];

const SUBFIELD_BLURBS = {
  'Social psychology': 'Priming, licensing, judgment and persuasion',
  'Cognitive psychology': 'Memory, attention, training and transfer',
  'Developmental psychology': 'Infancy, childhood and language',
  'Clinical psychology': 'Brief interventions and symptom change',
  'Health psychology': 'Behavior change, stress and wellbeing',
  'Personality psychology': 'Traits and everyday outcomes',
  'Educational psychology': 'Mindsets, learning and classrooms',
};

export default function Home() {
  useTitle(null);
  const navigate = useNavigate();
  const [recent, setRecent] = useState([]);
  const [stats, setStats] = useState({ studies: 0, participants: 0, preregistered: 0, subfieldCounts: {} });

  useEffect(() => {
    // If the server is unreachable the page still renders, with empty counts.
    recentRecords(3).then(setRecent).catch(() => {});
    repositoryStats().then(setStats).catch(() => {});
  }, []);

  const search = (q, scope = 'all') => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (scope !== 'all') p.set('scope', scope);
    navigate(`/search?${p}`);
  };

  return (
    <>
      <section className="band band-inverse hero" aria-labelledby="hero-heading">
        <div className="wrap hero-inner">
          <p className="eyebrow">Null results repository for psychology</p>
          <h1 id="hero-heading" className="display">Every study deserves a record.</h1>
          <p className="lead">
            Find out whether someone has already tested your question, and deposit the studies
            that did not find an effect. Each one gets a permanent page and a citation.
          </p>
          <SearchBar
            id="home-search"
            onSearch={search}
            chips={POPULAR.map((t) => ({ label: t, onClick: () => search(t) }))}
          />
        </div>
      </section>

      <section className="band" aria-label="Repository at a glance">
        <div className="wrap">
          <dl className="glance">
            <div>
              <dt>Studies deposited</dt>
              <dd>{stats.studies.toLocaleString('en-US')}</dd>
            </div>
            <div>
              <dt>Participants across all studies</dt>
              <dd>{stats.participants.toLocaleString('en-US')}</dd>
            </div>
            <div>
              <dt>Preregistered</dt>
              <dd>{stats.studies ? Math.round((stats.preregistered / stats.studies) * 100) : 0}%</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="band band-sunken" aria-labelledby="recent-heading">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Recently deposited</p>
              <h2 id="recent-heading" className="heading-2">New in the drawer</h2>
            </div>
            <Link className="fd-btn fd-btn-quiet" to="/search?sort=newest">
              Browse all studies <Icon as={ArrowRight} />
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="empty">
              <h2 className="heading-3">The drawer is empty so far.</h2>
              <p>Studies appear here once an admin has reviewed them. <Link to="/deposit">Deposit the first one</Link>.</p>
            </div>
          ) : (
            <div className="card-list">
              {recent.map((r) => <RecordCard key={r.id} record={r} />)}
            </div>
          )}
        </div>
      </section>

      <section className="band" aria-labelledby="subfield-heading">
        <div className="wrap">
          <p className="eyebrow">Browse</p>
          <h2 id="subfield-heading" className="heading-2">Browse by subfield</h2>
          <p className="section-intro">
            We are starting with psychology. Other disciplines will follow once the metadata for them is settled.
          </p>
          <ul className="subfield-grid">
            {SUBFIELDS.map((s) => (
              <li key={s}>
                <Link to={`/search?subfield=${encodeURIComponent(s)}`} className="subfield-link">
                  <span className="subfield-name">{s}</span>
                  <span className="subfield-blurb">{SUBFIELD_BLURBS[s]}</span>
                  <span className="subfield-count mono">
                    {stats.subfieldCounts[s] ?? 0} {(stats.subfieldCounts[s] ?? 0) === 1 ? 'study' : 'studies'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band band-sunken" aria-labelledby="why-heading">
        <div className="wrap">
          <p className="eyebrow">Why deposit</p>
          <h2 id="why-heading" className="heading-2">A null is a finding</h2>
          <div className="why-grid">
            <div className="why">
              <span className="why-icon"><Icon as={SearchIcon} /></span>
              <h3 className="heading-3">Save the next lab a year</h3>
              <p>Studies that find nothing rarely reach a journal, so other researchers run them again. A record here answers "has anyone tested this?" before they start.</p>
            </div>
            <div className="why">
              <span className="why-icon"><Icon as={BookMarked} /></span>
              <h3 className="heading-3">Correct the published record</h3>
              <p>Meta-analyses that only see significant results overestimate effects. Precise null estimates, with their confidence intervals and power, put the evidence back in balance.</p>
            </div>
            <div className="why">
              <span className="why-icon"><Icon as={Quote} /></span>
              <h3 className="heading-3">Get credit without a full paper</h3>
              <p>A deposit takes about twenty minutes. You get a permanent page and a ready-made citation, and your study can be cited like any other output.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="band band-inverse cta" aria-labelledby="cta-heading">
        <div className="wrap cta-inner">
          <div>
            <h2 id="cta-heading" className="heading-1">Have a study in your file drawer?</h2>
            <p className="lead">Add its hypothesis, design and key numbers. Attach data and materials if you can. An admin checks the metadata, then it is published.</p>
          </div>
          <div className="cta-actions">
            <Link className="fd-btn fd-btn-deposit" to="/deposit">
              <Icon as={ArrowUp} /> Deposit a study
            </Link>
            <Link className="cta-link" to="/about#guidelines">Read the deposit guidelines</Link>
          </div>
        </div>
      </section>
    </>
  );
}
