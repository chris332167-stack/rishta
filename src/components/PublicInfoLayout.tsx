import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type Props = { children: ReactNode };

const PublicInfoLayout = ({ children }: Props) => (
  <main className="public-info-page">
    <header className="public-info-header">
      <Link className="landing-brand" to="/" aria-label="Humraaz home"><span>h</span> Humraaz<span className="landing-period">.</span></Link>
      <nav aria-label="Public navigation">
        <Link to="/how-it-works">How it works</Link>
        <Link to="/safety">Safety</Link>
        <Link to="/faq">FAQ</Link>
        <Link to="/download">Download app</Link>
      </nav>
      <Link className="public-info-login" to="/">Open web app · Sign in / Join</Link>
    </header>
    <div className="public-info-content">{children}</div>
    <footer className="public-info-footer">
      <span>© 2026 Humraaz · Serious introductions, at your pace.</span>
      <nav aria-label="Footer navigation"><Link to="/">Home</Link><Link to="/how-it-works">How it works</Link><Link to="/safety">Safety</Link><Link to="/faq">FAQ</Link><Link to="/download">Android app</Link></nav>
    </footer>
  </main>
);

export default PublicInfoLayout;
