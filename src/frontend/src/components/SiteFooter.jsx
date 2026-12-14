import { Link } from 'react-router-dom';
import lockupReversed from '../../brand/logos/file-drawer-lockup-reversed.png';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <img src={lockupReversed} alt="The File Drawer, null results repository" width="168" height="166" />
          <p>A public record of the studies that did not find what they were looking for, so the next person asking the same question can.</p>
        </div>
        <nav aria-label="Repository">
          <h2 className="eyebrow">Repository</h2>
          <ul>
            <li><Link to="/search">Browse studies</Link></li>
            <li><Link to="/deposit">Deposit a study</Link></li>
            <li><Link to="/profile">My drawer</Link></li>
          </ul>
        </nav>
        <nav aria-label="About">
          <h2 className="eyebrow">About</h2>
          <ul>
            <li><Link to="/about#how">How it works</Link></li>
            <li><Link to="/about#guidelines">Deposit guidelines</Link></li>
            <li><Link to="/about#faq">Questions</Link></li>
          </ul>
        </nav>
        <nav aria-label="Help">
          <h2 className="eyebrow">Help</h2>
          <ul>
            <li><Link to="/about#contact">Contact and help</Link></li>
            <li><Link to="/about#policies">Terms and licensing</Link></li>
          </ul>
        </nav>
      </div>
      <div className="wrap footer-base">
        <p>A CSE 583 project at the University of Washington. Records are released under CC BY 4.0, CC0 1.0 or MIT, chosen by the depositor.</p>
      </div>
    </footer>
  );
}
