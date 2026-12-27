import { LogoMark } from "./Logo";
import { REPO_URL } from "../data";

const links = [
  { href: "#stack", label: "Stack" },
  { href: "#decisions", label: "Decisions" },
  { href: "#elsewhere", label: "Elsewhere" },
  { href: "#start", label: "Get started" },
];

export function Nav() {
  return (
    <header className="nav">
      <div className="container nav-inner">
        <a className="nav-brand" href="#top" aria-label="HELO — home">
          <LogoMark />
          <span className="nav-wordmark">
            <span className="nav-wordmark-main">HELO</span>
            <span className="nav-wordmark-sub">home enterprise labops</span>
          </span>
        </a>
        <nav className="nav-links" aria-label="Primary">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <a
          className="nav-github"
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="HELO on GitHub"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.43-2.69 5.41-5.25 5.69.41.36.77 1.05.77 2.13 0 1.54-.01 2.77-.01 3.14 0 .3.2.66.8.55A10.52 10.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
          </svg>
          <span className="nav-github-label">GitHub</span>
        </a>
      </div>
    </header>
  );
}
