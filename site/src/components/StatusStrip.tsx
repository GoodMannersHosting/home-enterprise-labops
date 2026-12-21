import { categories } from "../data";

const working = categories
  .flatMap((c) => c.items)
  .filter((i) => i.status === "working");

export function StatusStrip() {
  const doubled = [...working, ...working];
  return (
    <section className="status-strip" aria-label="Working tools">
      <div className="status-strip-label">
        <span className="pulse-dot" aria-hidden="true" />
        <span>{working.length} tools in production</span>
      </div>
      <div className="status-strip-track" aria-hidden="false">
        <div className="status-strip-inner">
          {doubled.map((tool, i) => (
            <span className="status-chip" key={`${tool.name}-${i}`}>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
              {tool.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
