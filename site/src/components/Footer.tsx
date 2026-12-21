import { LogoMark } from "./Logo";
import { EMAIL, REPO_URL } from "../data";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <LogoMark size={30} />
          <div>
            <p className="footer-name">HELO</p>
            <p className="footer-tag">Test Big Ideas in Small Spaces.</p>
          </div>
        </div>
        <dl className="footer-contact">
          <dt>questions?</dt>
          <dd>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </dd>
        </dl>
        <div className="footer-meta">
          <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>
          <span aria-hidden="true">·</span>
          <span>Made with Vite + React · deployed to GitHub Pages</span>
        </div>
      </div>
    </footer>
  );
}
