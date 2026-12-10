import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import Icon from '../components/Icon';
import { OutcomeTag } from '../components/OutcomeTag';
import lockup from '../../brand/logos/file-drawer-lockup-transparent.png';
import useTitle from './useTitle';

const ISSUES_URL = 'https://github.com/File-drawer-CSE/file_drawer_main/issues';

const FAQ = [
  ['Is a deposit the same as a publication?',
    'No. A deposit is a citable record with a DOI, closer to a dataset or preprint than a journal article. It is not peer reviewed, though a moderator checks that the metadata is complete and the files are safe to share. You can still publish the study elsewhere later.'],
  ['Can I deposit a study that is also under review at a journal?',
    'Usually yes. Most journals allow data and preprint deposits. Check your target journal\'s policy if you are unsure.'],
  ['What if my study was badly designed or underpowered?',
    'Deposit it and say so. Tag it Underpowered or Inconclusive and report the achieved power. Readers can weigh it accordingly, and it still tells them that someone tried.'],
  ['Do I have to share my data?',
    'No, but it helps. A record with only the hypothesis, design, sample size and estimate is still useful. Open data and materials earn their own tags and make the study usable in meta-analyses.'],
  ['Can I edit or withdraw a deposit?',
    'You can edit drafts at any time. Once a record has a DOI, changes create a new version and the earlier version stays visible, as on other repositories. Withdrawn records keep a tombstone page so citations still resolve.'],
  ['Who runs The File Drawer?',
    'It began as a CSE 583 project at the University of Washington. This site is a prototype: the studies shown are fictional samples, and deposits are stored only in your browser.'],
];

export default function About() {
  useTitle('How it works');
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <>
      <section className="band band-sunken about-hero">
        <div className="wrap about-hero-inner">
          <div>
            <p className="eyebrow">About</p>
            <h1 className="heading-1">Most studies that find null results are never seen again. We keep a record of them.</h1>
            <p className="lead-ink">
              The File Drawer is a public repository for null, inconclusive and failed-replication results in
              psychology. It is built for the researcher who has a finished study, no plans to write it up, and
              a sense that someone else will run it again.
            </p>
          </div>
          <img className="about-lockup" src={lockup} alt="The File Drawer logo: a shield around an open file drawer with an empty-set folder and rising arrows" width="220" height="217" />
        </div>
      </section>

      <div className="wrap about-layout">
        <nav className="about-toc" aria-label="On this page">
          <p className="fd-eyebrow">On this page</p>
          <ul>
            <li><a href="#why">Why null results matter</a></li>
            <li><a href="#how">How it works</a></li>
            <li><a href="#what">What you can deposit</a></li>
            <li><a href="#guidelines">Deposit guidelines</a></li>
            <li><a href="#faq">Questions</a></li>
            <li><a href="#contact">Contact and help</a></li>
            <li><a href="#policies">Terms and licensing</a></li>
          </ul>
        </nav>

        <div className="about-body prose-block">
          <section id="why" aria-labelledby="why-h">
            <h2 id="why-h" className="heading-2">Why null results matter</h2>
            <p>
              Journals publish significant results far more often than null ones, so studies that find nothing
              tend to stay in a file drawer. The cost shows up twice. Other labs spend time and participants
              testing ideas that have already been tested, and reviews and meta-analyses that only see the
              published studies overestimate how large effects are.
            </p>
            <p>
              A null result is a finding. A well-powered study that did not detect an effect narrows the range of
              plausible effect sizes. That is why every record here shows its sample size, effect estimate with a
              confidence interval, and power.
            </p>
          </section>

          <section id="how" aria-labelledby="how-h">
            <h2 id="how-h" className="heading-2">How it works</h2>
            <ol className="process">
              <li>
                <h3 className="heading-3">Create an account</h3>
                <p>Sign up with email or ORCID. Searching and reading never require an account.</p>
              </li>
              <li>
                <h3 className="heading-3">Describe the study</h3>
                <p>Five short steps: title, hypothesis, design, results and files. About twenty minutes. Save a draft at any point.</p>
              </li>
              <li>
                <h3 className="heading-3">A moderator checks the metadata</h3>
                <p>We check that required fields are complete, the title states the finding, and files contain no identifiable participant data. This is not peer review.</p>
              </li>
              <li>
                <h3 className="heading-3">It gets a DOI</h3>
                <p>Once approved, the record is published with a DOI and a ready-to-copy citation, and it shows up in search.</p>
              </li>
            </ol>
          </section>

          <section id="what" aria-labelledby="what-h">
            <h2 id="what-h" className="heading-2">What you can deposit</h2>
            <p>Completed or stopped studies in psychology whose main result did not support the hypothesis. Each record carries an outcome tag:</p>
            <dl className="tag-defs">
              <dt><OutcomeTag tone="null">Null result</OutcomeTag></dt>
              <dd>The study did not detect the effect it tested for, with adequate power.</dd>
              <dt><OutcomeTag tone="caution">Inconclusive</OutcomeTag></dt>
              <dd>The estimate is too uncertain to support or rule out a meaningful effect.</dd>
              <dt><OutcomeTag tone="caution">Underpowered</OutcomeTag></dt>
              <dd>The sample was smaller than needed to detect the expected effect.</dd>
              <dt><OutcomeTag tone="caution">Stopped early</OutcomeTag></dt>
              <dd>Data collection ended before the planned sample was reached.</dd>
              <dt><OutcomeTag tone="open">Replication attempt</OutcomeTag></dt>
              <dd>The study set out to reproduce a published finding.</dd>
            </dl>
            <p>We are starting with psychology and will add other disciplines once their metadata is settled.</p>
          </section>

          <section id="guidelines" aria-labelledby="guide-h">
            <h2 id="guide-h" className="heading-2">Deposit guidelines</h2>
            <h3 className="heading-3">Required</h3>
            <ul>
              <li>A title that states the finding in plain language, such as “Recalling past charitable acts does not reduce subsequent donations.” Not a question.</li>
              <li>The hypothesis you tested, in one sentence.</li>
              <li>The subfield, design and final sample size.</li>
              <li>A short summary of what you did and what you found.</li>
            </ul>
            <h3 className="heading-3">Strongly encouraged</h3>
            <ul>
              <li>The effect estimate with its 95% confidence interval, and achieved power with the effect size it was computed for.</li>
              <li>A link to the preregistration, if there was one.</li>
              <li>Data, analysis code and materials, with a codebook.</li>
            </ul>
            <h3 className="heading-3">Not accepted</h3>
            <ul>
              <li>Files that could identify a participant. Remove names, contact details, exact dates of birth and free-text responses that name people.</li>
              <li>Studies you do not have the right to share, for example data owned by a third party.</li>
            </ul>
            <h3 className="heading-3">Language</h3>
            <p>Write the way you would in a methods section. Say “did not detect” or “no reliable difference” rather than “failed” or “negative”. “Failed replication” is fine when the study was a replication attempt.</p>
          </section>

          <section id="faq" aria-labelledby="faq-h">
            <h2 id="faq-h" className="heading-2">Questions</h2>
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section id="contact" aria-labelledby="contact-h">
            <h2 id="contact-h" className="heading-2">Contact and help</h2>
            <p>
              To report a problem with a record, ask for help with a deposit, or suggest a feature, open an issue on
              the project repository. Include the record ID (for example FD-12) if your question is about a specific study.
            </p>
            <a className="fd-btn fd-btn-secondary" href={ISSUES_URL} target="_blank" rel="noreferrer">
              Open an issue on GitHub <Icon as={ExternalLink} />
            </a>
          </section>

          <section id="policies" aria-labelledby="pol-h">
            <h2 id="pol-h" className="heading-2">Terms and licensing</h2>
            <p>
              Depositors choose CC BY 4.0, which lets others reuse the record with credit, CC0 1.0, which places it in
              the public domain, or MIT, a permissive license common for code. Metadata is always CC0 so the record
              can be indexed.
            </p>
            <p>
              Records with a DOI are kept permanently. If a record has to be withdrawn, its page stays up with an
              explanation so existing citations still resolve.
            </p>
            <p className="muted">
              This is a prototype. Sample records are fictional, and accounts and deposits are kept only in your browser.{' '}
              <Link to="/search">Browse the sample records</Link>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
