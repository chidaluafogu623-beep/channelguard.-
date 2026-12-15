import Link from "next/link";

function Brand() { return <Link href="/" className="cg-public-brand"><svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="13" fill="#B9E8D2"/><path d="M24 10.5 35 15v8.2c0 7.2-4.6 12.3-11 15.1-6.4-2.8-11-7.9-11-15.1V15l11-4.5Z" stroke="#18372D" stroke-width="2.5" stroke-linejoin="round"/><path d="m18.7 23.8 3.5 3.5 7.2-7.4" stroke="#18372D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>CHANNELGUARD</span></Link>; }

const features = [
  { name: "NEXA", label: "AI BUSINESS INTELLIGENCE", icon: "✳", text: "A business-aware AI assistant that helps you understand your numbers, spot opportunities and decide what to do next." },
  { name: "GrowthPilot", label: "GROWTH & ACQUISITION", icon: "↗", text: "Plan focused marketing, shape campaigns and build a more deliberate path to reaching customers." },
  { name: "Guardian", label: "BUSINESS OVERSIGHT", icon: "⬡", text: "A growing set of tools designed to help you monitor business health and stay ahead of operational issues." },
];

export default function Home() {
  return <main className="public-shell">
    <div className="public-container">
      <header className="public-nav"><Brand /><nav><Link className="public-login" href="/marketplace">Explore marketplace</Link><Link className="public-login" href="/login">Log in</Link><Link className="public-get-started" href="/signup">Get started</Link></nav></header>
      <section className="public-hero">
        <div className="public-hero-mark"><svg viewBox="0 0 48 48" width="64" height="64" fill="none" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="13" fill="#B9E8D2"/><path d="M24 10.5 35 15v8.2c0 7.2-4.6 12.3-11 15.1-6.4-2.8-11-7.9-11-15.1V15l11-4.5Z" stroke="#18372D" stroke-width="2.5" stroke-linejoin="round"/><path d="m18.7 23.8 3.5 3.5 7.2-7.4" stroke="#18372D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <p className="public-eyebrow"><span/> THE AI GROWTH OPERATOR FOR EVERY ONLINE BUSINESS</p>
        <h1>Run your online business<br/>with <em>clarity.</em></h1>
        <p className="public-hero-copy">Bring business intelligence, growth planning and day-to-day operations into one calm, connected workspace.</p>
        <div className="public-hero-actions"><Link href="/signup" className="public-get-started public-primary-cta">Create your workspace <span>↗</span></Link><Link href="/login" className="public-secondary-cta">Sign in</Link></div>
      </section>
      <section className="public-features"><div className="public-section-heading"><div><p className="public-eyebrow">ONE CONNECTED WORKSPACE</p><h2>Clarity across your business.</h2></div><span className="public-section-note">BUILT TO GROW WITH YOU</span></div>
        <div className="public-feature-grid">{features.map((feature)=><article className="public-feature-card" key={feature.name}><div className="public-feature-top"><span className="public-feature-icon">{feature.icon}</span><span className="public-roadmap">Roadmap</span></div><p>{feature.label}</p><h3>{feature.name}</h3><div className="public-feature-rule"/><span className="public-feature-copy">{feature.text}</span></article>)}</div>
      </section>
      <footer className="public-footer"><span>© {new Date().getFullYear()} CHANNELGUARD</span><span>Knowledge. Clarity. Better business decisions.</span><nav className="public-legal-links"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav></footer>
    </div>
  </main>;
}