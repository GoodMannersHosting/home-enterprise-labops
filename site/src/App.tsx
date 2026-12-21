import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { StatusStrip } from "./components/StatusStrip";
import { StackSection } from "./components/StackSection";
import { DecisionsSection } from "./components/DecisionsSection";
import { ElsewhereSection } from "./components/ElsewhereSection";
import { GettingStartedSection } from "./components/GettingStartedSection";
import { Footer } from "./components/Footer";

export default function App() {
  return (
    <div className="site">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <StatusStrip />
        <StackSection />
        <DecisionsSection />
        <ElsewhereSection />
        <GettingStartedSection />
      </main>
      <Footer />
    </div>
  );
}
