"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Props = { firstName: string; businessName: string; businessType: string; businessDescription: string };

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<string, React.ReactNode> = {
    revenue: <><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M16 6h4v4"/></>,
    customers: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    products: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></>,
    health: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/></>,
    growth: <><path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a8 8 0 0 0 0-6l1.4-1.1-1.4-2.4-1.7.7a8 8 0 0 0-1.7-1L15.7 3h-2.8l-.3 2.2a8 8 0 0 0-1.7 1l-1.7-.7-1.4 2.4L9.2 9a8 8 0 0 0 0 6l-1.4 1.1 1.4 2.4 1.7-.7a8 8 0 0 0 1.7 1l.3 2.2h2.8l.3-2.2a8 8 0 0 0 1.7-1l1.7.7 1.4-2.4L19.4 15Z"/></>,
  };
  return <svg {...common}>{paths[name] || paths.sparkle}</svg>;
}

function Greeting({ firstName }: { firstName: string }) {
  const [greeting, setGreeting] = useState("Good morning");
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);
  return <h1>{greeting}, {firstName}.</h1>;
}

const suggestions = ["What should I focus on this week?", "Help me plan my next campaign", "How is my business doing?"];

export function DashboardExperience({ firstName, businessName, businessType, businessDescription }: Props) {
  return <main className="cg-dashboard cg-dashboard-refresh">
    <div className="cg-page-heading">
      <div><div className="cg-overline"><span className="cg-live-dot"/> YOUR COMMAND CENTRE</div><Greeting firstName={firstName}/><p>One clear view of your business. One smarter move at a time.</p></div>
      <div className="cg-heading-actions"><span className="cg-date-chip">◷ &nbsp;Workspace overview</span><Link href="/nexa" className="cg-primary-button"><Icon name="sparkle" size={15}/> Ask NEXA <Icon name="arrow" size={14}/></Link></div>
    </div>

    <section className="cg-business-strip"><div className="cg-business-icon">{businessName.slice(0,1).toUpperCase()}</div><div className="cg-business-meta"><small>ACTIVE BUSINESS</small><strong>{businessName}</strong><span>{businessType}{businessDescription ? " · " + businessDescription : ""}</span></div><span className="cg-plan-chip">FREE WORKSPACE</span><Link href="/settings" className="cg-quiet-link">Manage workspace <Icon name="arrow" size={12}/></Link></section>

    {(() => {
      const setupSteps = [
        { id: "workspace", label: "Create workspace", href: "/settings", done: true },
        { id: "brain", label: "Build your Business Brain", href: "/business-brain", done: false },
        { id: "channel", label: "Connect a sales channel", href: "/settings", done: false },
        { id: "products", label: "Add your products and offers", href: "/discover", done: false },
        { id: "assessment", label: "Run your growth assessment", href: "/nexa?prompt=Run%20my%20growth%20assessment%20and%20help%20me%20establish%20a%20baseline.", done: false },
      ];
      const completedCount = setupSteps.filter((step) => step.done).length;
      const progress = Math.round((completedCount / setupSteps.length) * 100);
      return (
        <section className="setup-card" aria-labelledby="workspace-setup-title">
          <p className="eyebrow">A FEW QUICK STEPS</p>
          <h2 className="setup-title" id="workspace-setup-title">Get your workspace ready</h2>
          <p className="setup-sub">A little setup helps NEXA give you more useful insights.</p>
          <div className="progress-row">
            <span className="progress-label">{completedCount} of {setupSteps.length} complete</span>
            <span className="progress-pct">{progress}%</span>
          </div>
          <div className="progress-track" role="progressbar" aria-label="Workspace setup progress" aria-valuemin={0} aria-valuemax={setupSteps.length} aria-valuenow={completedCount}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <ul className="steps">
            {setupSteps.map((step) => (
              <li key={step.id}>
                {step.done ? (
                  <div className="step done">
                    <span className="step-icon"><Icon name="check" size={16} /></span>
                    <span className="step-label">{step.label}</span>
                    <span className="pill-done">Done</span>
                  </div>
                ) : (
                  <Link className="step" href={step.href}>
                    <span className="step-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" /></svg></span>
                    <span className="step-label">{step.label}</span>
                    <span className="chev"><Icon name="arrow" size={17} /></span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      );
    })()}

    <section className="cg-section-heading"><div><h2>Your business, at a glance</h2><p>Your workspace is ready. Connect the tools you use to unlock live insights.</p></div><span className="cg-muted-tag">LIVE DATA WILL APPEAR HERE</span></section>
    <section className="cg-metric-grid">
      <article className="cg-metric cg-metric-empty"><div className="cg-metric-title"><span>Revenue</span><span className="cg-metric-icon"><Icon name="revenue"/></span></div><div className="cg-empty-metric"><svg viewBox="0 0 120 32" aria-hidden="true"><path d="M2 25 C14 23 17 11 29 17 S45 27 57 15 75 18 85 8 103 15 118 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 4" opacity=".45"/></svg><Link href="/settings" className="cg-connect-button">Connect</Link></div><small>Connect a sales channel to see revenue here.</small></article>
      <article className="cg-metric cg-metric-empty"><div className="cg-metric-title"><span>Customers</span><span className="cg-metric-icon"><Icon name="customers"/></span></div><div className="cg-empty-metric"><div className="cg-people-placeholder"><span/></div><Link href="/settings" className="cg-connect-button">Connect</Link></div><small>Customer insights appear once connected.</small></article>
      <article className="cg-metric cg-metric-empty"><div className="cg-metric-title"><span>Products &amp; offers</span><span className="cg-metric-icon"><Icon name="products"/></span></div><div className="cg-empty-metric"><svg viewBox="0 0 120 32" aria-hidden="true"><path d="M2 24 18 20 31 23 45 12 59 17 74 9 90 14 105 5 118 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 4" opacity=".45"/></svg><Link href="/discover" className="cg-connect-button">Connect</Link></div><small>Add an offer to start exploring insights.</small></article>
      <article className="cg-metric cg-metric-health"><div className="cg-metric-title"><span>Growth health</span><span className="cg-metric-icon"><Icon name="health"/></span></div><div className="cg-health-content"><div className="cg-health-ring"><svg viewBox="0 0 56 56" aria-label="Growth health not assessed"><circle cx="28" cy="28" r="23" fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="4"/><circle cx="28" cy="28" r="23" fill="none" stroke="#B9E8D2" strokeWidth="4" strokeDasharray="0 145" strokeLinecap="round" transform="rotate(-90 28 28)"/></svg><span>—</span></div><Link href="/nexa?prompt=Assess%20my%20business%20growth%20health%20and%20establish%20a%20baseline." className="cg-connect-button">Run assessment</Link></div><small>NEXA can help establish your baseline.</small></article>
    </section>

    <section className="cg-nexa-suggestions"><div className="cg-nexa-suggestion-heading"><span className="cg-nexa-suggestion-mark"><Icon name="sparkle" size={21}/></span><div><span className="cg-overline">YOUR AI GROWTH OPERATOR</span><h2>Ask NEXA</h2><p>Start with a question. Get a clearer next move.</p></div><span className="cg-available"><i/> READY</span></div><div className="cg-suggestion-chips">{suggestions.map(question=><Link key={question} href={`/nexa?prompt=${encodeURIComponent(question)}`} className="cg-suggestion-chip">{question}<Icon name="arrow" size={14}/></Link>)}</div></section>

    <section className="cg-main-grid">
      <article className="cg-nexa-panel"><div className="cg-nexa-panel-top"><span className="cg-nexa-mini"><Icon name="sparkle" size={14}/></span><span className="cg-overline">YOUR AI GROWTH OPERATOR</span><span className="cg-available"><i/> READY</span></div><h2>Make your next move<br/><em>count.</em></h2><p>NEXA helps you find the real growth bottleneck, sharpen your offer and decide what to do next—using the context you share about your business.</p><Link href="/nexa" className="cg-nexa-cta">Start a conversation <Icon name="arrow" size={14}/></Link><div className="cg-nexa-foot">BUSINESS-AWARE · PRIVATE TO YOUR WORKSPACE</div></article>
      <article className="cg-activity-panel"><div className="cg-panel-heading"><div><h3>Recommended starting points</h3><p>Build the context behind better decisions.</p></div><span>•••</span></div><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon"><Icon name="customers"/></span><span><b>Define your best customer</b><small>Clarify who your offer is built for.</small></span><Icon name="arrow" size={14}/></Link><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon"><Icon name="products"/></span><span><b>Review your offer</b><small>Find what makes it worth choosing.</small></span><Icon name="arrow" size={14}/></Link><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon"><Icon name="growth"/></span><span><b>Build an acquisition plan</b><small>Choose a practical route to customers.</small></span><Icon name="arrow" size={14}/></Link><div className="cg-activity-note">No activity to show yet. Your workspace will build a useful history as you work.</div></article>
    </section>

    <section className="cg-tools-heading"><div><h2>Explore your workspace</h2><p>Your business tools, organised around the work.</p></div><Link href="/nexa">Open NEXA <Icon name="arrow" size={13}/></Link></section>
    <section className="cg-tool-grid">
      <Link href="/nexa" className="cg-tool-card"><span><Icon name="sparkle"/></span><b>NEXA</b><small>Business intelligence</small><em>AVAILABLE</em></Link>
      <article className="cg-tool-card is-soon"><span><Icon name="growth"/></span><b>GrowthPilot</b><small>Campaigns &amp; acquisition</small><em>IN DEVELOPMENT</em></article>
      <article className="cg-tool-card is-soon"><span><Icon name="products"/></span><b>Discover</b><small>Customer marketplace</small><em>IN DEVELOPMENT</em></article>
      <article className="cg-tool-card is-soon"><span><Icon name="customers"/></span><b>PartnerLink</b><small>Creators &amp; affiliates</small><em>IN DEVELOPMENT</em></article>
      <article className="cg-tool-card is-soon"><span><Icon name="health"/></span><b>Guardian</b><small>Business protection</small><em>IN DEVELOPMENT</em></article>
      <article className="cg-tool-card is-soon"><span><Icon name="revenue"/></span><b>Pulse</b><small>Analytics &amp; insights</small><em>IN DEVELOPMENT</em></article>
    </section>
    <footer className="cg-dashboard-footer"><span>CHANNELGUARD</span><span>BUILT FOR CLEARER DECISIONS.</span></footer>
    <nav className="cg-mobile-bottom-nav" aria-label="Mobile navigation">
      <Link href="/dashboard" className="is-active"><Icon name="home" size={19}/><span>Home</span></Link><Link href="/nexa"><Icon name="sparkle" size={19}/><span>NEXA</span></Link><Link href="/growthpilot"><Icon name="growth" size={19}/><span>Growth</span></Link><Link href="/settings"><Icon name="settings" size={19}/><span>Settings</span></Link>
    </nav>
  </main>;
}
