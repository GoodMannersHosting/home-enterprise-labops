import { useState } from "react";
import { REPO_URL } from "../data";

interface Step {
  title: string;
  body: string;
  code?: string;
}

const steps: Step[] = [
  {
    title: "Clone the repo",
    body: "Grab a copy of the lab and walk the GitOps flow.",
    code: `git clone ${REPO_URL}.git\ncd home-enterprise-labops`,
  },
  {
    title: "Set up your environment",
    body: "Requires GoTask. On macOS, install it with Homebrew, then run the task.",
    code: `brew install go-task\ntask`,
  },
  {
    title: "Explore the stack",
    body: "Everything lives in kubernetes/ — go in and trace how each piece is deployed.",
    code: `kustomize build kubernetes/`,
  },
];

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — no-op */
    }
  };

  return (
    <div className="code-block">
      <pre className="code-block-pre">
        <code>{code}</code>
      </pre>
      <button className="code-copy" onClick={copy} aria-label="Copy command">
        {copied ? "copied!" : "copy"}
      </button>
    </div>
  );
}

export function GettingStartedSection() {
  return (
    <section className="section section-alt" id="start">
      <div className="container">
        <header className="section-head">
          <p className="section-index">04 / getting started</p>
          <h2 className="section-title">Spin up the lab</h2>
          <p className="section-lede">
            You'll need a Talos Linux cluster and basic familiarity with Kubernetes.
            Patience — these things take time to spin up.
          </p>
        </header>
        <div className="steps">
          {steps.map((step, i) => (
            <article className="step" key={step.title}>
              <div className="step-badge" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </div>
              <div className="step-body">
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.body}</p>
                {step.code && <CodeBlock code={step.code} />}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
