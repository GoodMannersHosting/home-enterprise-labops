import { categories } from "../data";
import { StatusPill } from "./StatusPill";

export function StackSection() {
  const working = categories
    .flatMap((c) => c.items)
    .filter((i) => i.status === "working").length;
  const wip = categories
    .flatMap((c) => c.items)
    .filter((i) => i.status === "in-progress").length;
  const planned = categories
    .flatMap((c) => c.items)
    .filter((i) => i.status === "not-started").length;

  return (
    <section className="section" id="stack">
      <div className="container">
        <header className="section-head">
          <p className="section-index">01 / stack</p>
          <h2 className="section-title">What's actually running</h2>
          <p className="section-lede">
            The current state of the lab. Everything is version-controlled in this
            repo and synced by ArgoCD.
          </p>
          <div className="stack-summary" aria-label="Status summary">
            <span className="stack-summary-item"><strong>{working}</strong> working</span>
            <span className="stack-summary-sep" aria-hidden="true" />
            <span className="stack-summary-item"><strong>{wip}</strong> in progress</span>
            <span className="stack-summary-sep" aria-hidden="true" />
            <span className="stack-summary-item"><strong>{planned}</strong> planned</span>
          </div>
        </header>
        <div className="stack-grid">
          {categories.map((cat) => (
            <article className="stack-card" key={cat.title}>
              <h3 className="stack-card-title">{cat.title}</h3>
              <ul className="stack-list">
                {cat.items.map((item) => (
                  <li key={item.name} className="stack-row">
                    <span className="stack-row-name">
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.name}
                        </a>
                      ) : (
                        item.name
                      )}
                    </span>
                    <StatusPill status={item.status} />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
