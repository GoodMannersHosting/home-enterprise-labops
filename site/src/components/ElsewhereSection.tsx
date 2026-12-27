import { elsewhere, CLOUD_SECURITY_URL } from "../data";

export function ElsewhereSection() {
  return (
    <section className="section" id="elsewhere">
      <div className="container">
        <header className="section-head">
          <p className="section-index">03 / elsewhere</p>
          <h2 className="section-title">What lives elsewhere</h2>
          <p className="section-lede">
            The following services run in the{" "}
            <a href={CLOUD_SECURITY_URL} target="_blank" rel="noreferrer">
              cloud-security-cluster
            </a>{" "}
            repo, complementing HELO with enterprise security tooling.
          </p>
        </header>
        <div className="elsewhere-grid">
          {elsewhere.map((item) => (
            <div className="elsewhere-card" key={item.name}>
              <h3 className="elsewhere-name">{item.name}</h3>
              <p className="elsewhere-purpose">{item.purpose}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
