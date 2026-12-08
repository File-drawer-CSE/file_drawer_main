import { Link } from 'react-router-dom';
import { NullGlyph } from '../components/OutcomeTag';
import useTitle from './useTitle';

export default function NotFound({ what = 'page' }) {
  useTitle(`No such ${what}`);
  return (
    <section className="band notfound">
      <div className="wrap narrow">
        <span className="notfound-glyph" aria-hidden="true"><NullGlyph /></span>
        <p className="eyebrow">Null result</p>
        <h1 className="heading-1">We looked, and there is no {what} at this address.</h1>
        <p className="lead-ink">
          The link may be mistyped, or the {what} may have moved. A search usually finds it.
        </p>
        <div className="fd-row">
          <Link className="fd-btn fd-btn-primary" to="/search">Browse studies</Link>
          <Link className="fd-btn fd-btn-quiet" to="/">Go to the home page</Link>
        </div>
      </div>
    </section>
  );
}
