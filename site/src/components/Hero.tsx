import { LogoMark } from "./Logo";
import { REPO_URL } from "../data";

const chips = [
  "Talos",
  "Cilium + BGP",
  "Istio",
  "ArgoCD",
  "TOPF",
  "Harbor",
  "OpenBao",
  "Authentik",
];

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="container hero-inner">
        <div className="hero-eyebrow reveal">
          <span className="hero-eyebrow-line" />
          <LogoMark size={20} />
          <span>home enterprise labops — a production-like playground</span>
          <span className="hero-eyebrow-line" />
        </div>
        <h1 className="hero-title reveal reveal-1">
          Test big ideas
          <br />
          in <em>small spaces</em>.
        </h1>
        <p className="hero-sub reveal reveal-2">
          A self-hosted, production-like Kubernetes infrastructure you can spin up
          in your own lab. GitOps-first, declarative, and designed to be broken,
          rebuilt, and learned from.
        </p>
        <div className="hero-ctas reveal reveal-3">
          <a className="btn btn-primary" href={REPO_URL} target="_blank" rel="noreferrer">
            View the repo
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17L17 7M17 7H7M17 7v10" />
            </svg>
          </a>
          <a className="btn btn-ghost" href="#start">
            Get started
          </a>
        </div>
        <ul className="hero-chips reveal reveal-4" aria-label="Core stack">
          {chips.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
