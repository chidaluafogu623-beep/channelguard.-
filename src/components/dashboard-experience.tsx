"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Props = { firstName: string; businessName: string; businessType: string; businessDescription: string };

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.65, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<string, React.ReactNode> = {
    revenue: <><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M16 6h4v4"/></>,
    customers: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    products: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></>,
    health: <path d="M3 12h4l3-8 4 16 3-8h4"/>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/></>,
    shield: <><path d="M12 3 20 6v6c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></>,
    network: <><circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="m8 8.5 2.5 7M16 8.5l-2.5 7M8.5 7h7"/></>,
    pulse: <path d="M2 12h4l3-8 4 16 3-8h6"/>,
    growth: <><path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a8 8 0 0 0 0-6l1.4-1.1-1.4-2.4-1.7.7a8 8 0 0 0-1.7-1L15.7 3h-2.8l-.3 2.2a8 8 0 0 0-1.7 1l-1.7-.7-1.4 2.4L9.2 9a8 8 0 0 0 0 6l-1.4 1.1 1.4 2.4 1.7-.7a8 8 0 0 0 1.7 1l.3 2.2h2.8l.3-2.2a8 8 0 0 0 1.7-1l1.7.7 1.4-2.4L19.4 15Z"/></>,
    discover: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z"/></>,
    partner: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 16a5 5 0 0 1 5 4"/></>,
  };
  return <svg {...common}>{paths[name] || paths.sparkle}</svg>;
}

function Greeting({ firstName }: { firstName: string }) {
  const [greeting, setGreeting] = useState("Good morning");
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);
  return <h1>{greeting}, <span>{firstName}.</span></h1>;
}

const pillars = [
  { name: "NEXA", descriptor: "Business intelligence", detail: "Your business-aware AI partner", icon: "sparkle", href: "/nexa", status: "Available", live: true },
  { name: "GrowthPilot", descriptor: "Growth & acquisition", detail: "Turn insight into a growth plan", icon: "growth", href: "/growthpilot", status: "Available", live: true },
  { name: "Discover", descriptor: "Customer network", detail: "Put your offers in front of buyers", icon: "discover", href: "/discover", status: "Available", live: true },
  { name: "PartnerLink", descriptor: "Creator partnerships", detail: "Build your partner network", icon: "partner", href: "/partnerlink", status: "Available", live: true },
  { name: "Guardian", descriptor: "Business oversight", detail: "Keep track of business health", icon: "shield", href: "/guardian", status: "In development", live: false },
  { name: "Pulse", descriptor: "Analytics & insights", detail: "Understand the numbers that matter", icon: "pulse", href: "/pulse", status: "Available", live: true },
];

export function DashboardExperience({ firstName, businessName, businessType, businessDescription }: Props) {
  const setupSteps = [
    { label: "Workspace created", note: "Your business profile is ready", done: true, href: "/settings" },
    { label: "Connect a sales channel", note: "Bring your business activity into view", done: false, href: "/settings" },
    { label: "Add your first offer", note: "Give NEXA something to help you grow", done: false, href: "/business-brain" },
    { label: "Set your growth baseline", note: "Get a clearer starting point", done: false, href: "/nexa?prompt=Assess%20my%20business%20and%20help%20me%20set%20a%20growth%20baseline." },
  ];
  const complete = setupSteps.filter((step) => step.done).length;
  return <main className="cg-dashboard cg-dashboard-v3">
    <header className="cg-v3-welcome">
      <div>
        <div className="cg-v3-eyebrow"><span className="cg-live-dot" /> BUSINESS COMMAND CENTRE</div>
        <Greeting firstName={firstName} />
        <p>Your business, your opportunities, and your next move — in one place.</p>
      </div>
      <Link href="/nexa" className="cg-v3-ask"><span><Icon name="sparkle" size={17}/></span><span><small>YOUR AI BUSINESS PARTNER</small><strong>Talk to NEXA</strong></span><Icon name="arrow" size={16}/></Link>
    </header>

    <section className="cg-v3-business">
      <div className="cg-v3-business-mark">{businessName.slice(0,1).toUpperCase()}</div>
      <div className="cg-v3-business-copy"><small>YOUR ACTIVE WORKSPACE</small><strong>{businessName}</strong><span>{businessType}{businessDescription ? " · " + businessDescription : ""}</span></div>
      <span className="cg-v3-workspace-status"><i/> Workspace active</span>
      <Link href="/settings" aria-label="Manage workspace"><Icon name="settings" size={17}/></Link>
    </section>

    <section className="cg-v3-section-head">
      <div><span className="cg-v3-kicker">BUSINESS SNAPSHOT</span><h2>Your business at a glance</h2><p>Connect your tools to turn this overview into live intelligence.</p></div>
      <span className="cg-v3-data-note">AWAITING YOUR DATA</span>
    </section>
    <section className="cg-v3-metrics">
      <article className="cg-v3-metric"><div><span>Revenue</span><i><Icon name="revenue" size={17}/></i></div><strong>—</strong><small>Connect a sales channel to track income.</small><Link href="/settings">Connect source <Icon name="arrow" size={12}/></Link></article>
      <article className="cg-v3-metric"><div><span>Customers</span><i><Icon name="customers" size={17}/></i></div><strong>—</strong><small>Understand the people behind your sales.</small><Link href="/discover">Explore network <Icon name="arrow" size={12}/></Link></article>
      <article className="cg-v3-metric"><div><span>Products & offers</span><i><Icon name="products" size={17}/></i></div><strong>—</strong><small>Build your offer catalogue and get organised.</small><Link href="/business-brain">Manage offers <Icon name="arrow" size={12}/></Link></article>
      <article className="cg-v3-metric cg-v3-health"><div><span>Growth health</span><i><Icon name="health" size={17}/></i></div><strong className="cg-v3-health-value">Not assessed</strong><small>Establish a baseline with NEXA.</small><Link href="/nexa?prompt=Assess%20my%20business%20growth%20health.">Run assessment <Icon name="arrow" size={12}/></Link></article>
    </section>

    <section className="cg-v3-feature-grid">
      <article className="cg-v3-nexa">
        <div className="cg-v3-nexa-orbit cg-v3-orbit-one"/><div className="cg-v3-nexa-orbit cg-v3-orbit-two"/>
        <div className="cg-v3-nexa-top"><span className="cg-v3-nexa-symbol"><Icon name="sparkle" size={19}/></span><span>CHANNELGUARD INTELLIGENCE</span><i><b/> ONLINE</i></div>
        <div className="cg-v3-nexa-content"><span className="cg-v3-kicker">MEET YOUR BUSINESS PARTNER</span><h2>Think clearer.<br/><em>Move smarter.</em></h2><p>NEXA understands your business, helps uncover what is holding it back, and turns your next decision into a practical plan.</p><Link href="/nexa">Open NEXA <Icon name="arrow" size={15}/></Link><div className="cg-v3-prompts"><span>START WITH A QUESTION</span><Link href="/nexa?prompt=What%20should%20I%20focus%20on%20this%20week%3F">What should I focus on this week?</Link><Link href="/nexa?prompt=Help%20me%20plan%20my%20next%20campaign.">Plan my next campaign</Link></div></div>
        <div className="cg-v3-nexa-foot"><span>BUSINESS-AWARE</span><span>PRIVATE TO YOUR WORKSPACE</span></div>
      </article>

      <article className="cg-v3-setup">
        <div className="cg-v3-setup-head"><div><span className="cg-v3-kicker">YOUR STARTING POINT</span><h2>Build your foundation</h2><p>A few essentials will help ChannelGuard work smarter with you.</p></div><span className="cg-v3-setup-count">{String(complete).padStart(2,"0")}<small> / {String(setupSteps.length).padStart(2,"0")}</small></span></div>
        <div className="cg-v3-progress" role="progressbar" aria-label="Workspace foundation progress" aria-valuemin={0} aria-valuemax={setupSteps.length} aria-valuenow={complete}><span style={{width: (complete / setupSteps.length * 100) + "%"}}/></div>
        <div className="cg-v3-steps">{setupSteps.map((step,index)=><Link href={step.href} key={step.label} className={step.done ? "is-complete" : ""}><span className="cg-v3-step-index">{step.done ? <Icon name="check" size={13}/> : String(index+1).padStart(2,"0")}</span><span><strong>{step.label}</strong><small>{step.note}</small></span><Icon name="arrow" size={15}/></Link>)}</div>
      </article>
    </section>

    <section className="cg-v3-pillars-section">
      <div className="cg-v3-section-head"><div><span className="cg-v3-kicker">ONE CONNECTED ECOSYSTEM</span><h2>Your business, powered by six pillars.</h2><p>Every workspace is designed to work together around your business.</p></div><span className="cg-v3-data-note">CHANNELGUARD WORKSPACES</span></div>
      <div className="cg-v3-pillars">{pillars.map((pillar,index)=><Link href={pillar.href} key={pillar.name} className={pillar.live ? "cg-v3-pillar" : "cg-v3-pillar is-roadmap"}><span className="cg-v3-pillar-number">0{index+1}</span><span className="cg-v3-pillar-icon"><Icon name={pillar.icon} size={20}/></span><strong>{pillar.name}</strong><small>{pillar.descriptor}</small><p>{pillar.detail}</p><span className="cg-v3-pillar-bottom"><i className={pillar.live ? "is-live" : ""}/>{pillar.status}<Icon name="arrow" size={14}/></span></Link>)}</div>
    </section>

    <footer className="cg-v3-footer"><span>CHANNELGUARD <i>•</i> BUSINESS, IN BETTER FOCUS.</span><Link href="/settings">Workspace settings <Icon name="arrow" size={12}/></Link></footer>
    <nav className="cg-mobile-bottom-nav" aria-label="Mobile navigation"><Link href="/dashboard" className="is-active"><Icon name="settings" size={19}/><span>Home</span></Link><Link href="/nexa"><Icon name="sparkle" size={19}/><span>NEXA</span></Link><Link href="/growthpilot"><Icon name="growth" size={19}/><span>Growth</span></Link><Link href="/settings"><Icon name="settings" size={19}/><span>Settings</span></Link></nav>
  </main>;
}
