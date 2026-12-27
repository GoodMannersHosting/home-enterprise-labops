import { decisions } from "../data";

export function DecisionsSection() {
  return (
    <section className="section section-alt" id="decisions">
      <div className="container">
        <header className="section-head">
          <p className="section-index">02 / decisions</p>
          <h2 className="section-title">Technology decisions</h2>
          <p className="section-lede">
            Why things look the way they do — the reasoning behind the stack, not
            just the list of tools.
          </p>
        </header>
        <div className="decisions-grid">
          {decisions.map((d) => (
            <article className="decision-card" key={d.index}>
              <span className="decision-index" aria-hidden="true">
                {d.index}
              </span>
              <h3 className="decision-title">{d.title}</h3>
              <p className="decision-body">{d.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
