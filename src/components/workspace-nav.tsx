"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SignOutButton } from "@/components/signout-button";

const items = [
  { label: "Overview", href: "/dashboard", icon: "⌂", group: "WORKSPACE" },
  { label: "NEXA", href: "/nexa", icon: "✳", group: "WORKSPACE" },
  { label: "Business Brain", href: "/business-brain", icon: "◉", group: "WORKSPACE" },
  { label: "GrowthPilot", href: "/growthpilot", icon: "↗", group: "GROW" },
  { label: "Discover", href: "/discover", icon: "◈", group: "GROW" },
  { label: "PartnerLink", href: "/partnerlink", icon: "⌘", group: "GROW" },
  { label: "Guardian", href: "/guardian", icon: "⬡", group: "OPERATE" },
  { label: "Pulse", href: "/pulse", icon: "⌁", group: "OPERATE" },
  { label: "Automation", href: "/automation", icon: "⟳", group: "OPERATE" },
];
const groups = ["WORKSPACE", "GROW", "OPERATE"];

function BrandMark() {
  return <span className="cg-symbol" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 2.5 25.2 14.8 37.5 20l-12.3 5.2L20 37.5l-5.2-12.3L2.5 20l12.3-5.2L20 2.5Z" stroke="currentColor" strokeWidth="1.8"/><path d="M20 11.5 23.4 16.6 28.5 20l-5.1 3.4L20 28.5l-3.4-5.1L11.5 20l5.1-3.4L20 11.5Z" fill="currentColor"/></svg></span>;
}

export function WorkspaceNav({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  return <div className={`cg-app ${collapsed ? "cg-collapsed" : ""}`}>
    <aside className={`cg-sidebar ${open ? "cg-sidebar-open" : ""}`}>
      <Link href="/dashboard" className="cg-brand"><BrandMark/><span>CHANNEL<span>GUARD</span></span></Link>
      <div className="cg-workspace-switch"><span className="cg-workspace-avatar">C</span><span><b>My workspace</b><small>Current workspace</small></span></div>
      <nav className="cg-nav">
        {groups.map(group => <section className="cg-nav-group" key={group}><p>{group}</p>{items.filter(item => item.group === group).map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`cg-nav-link ${pathname === item.href ? "active" : ""}`}><span className="cg-nav-icon">{item.icon}</span><span>{item.label}</span>{item.label === "NEXA" && <i className="cg-live-dot"/>}</Link>)}</section>)}
      </nav>
      <div className="cg-sidebar-bottom">
        <Link href="/settings" className={`cg-nav-link ${pathname === "/settings" ? "active" : ""}`}><span className="cg-nav-icon">⚙</span><span>Settings</span></Link>
        <div className="cg-account"><span className="cg-account-avatar">{(email[0] || "U").toUpperCase()}</span><span className="cg-account-copy"><b>{email.split("@")[0]}</b><small>{email}</small></span><span className="cg-account-menu">···</span></div>
        <div className="cg-signout"><SignOutButton/></div>
      </div>
    </aside>
    {open && <button className="cg-scrim" aria-label="Close navigation" onClick={() => setOpen(false)}/>}
    <div className="cg-main">
      <header className="cg-topbar">
        <div className="cg-top-left"><button className="cg-menu-trigger" onClick={() => { if (window.matchMedia("(max-width: 760px)").matches) setOpen(!open); else setCollapsed(!collapsed); }} aria-label="Toggle navigation"><span>•••</span></button><button className="cg-collapse-trigger" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar">☷</button><span className="cg-breadcrumb">Workspace <span>/</span> {items.find(i => i.href === pathname)?.label || (pathname === "/settings" ? "Settings" : pathname === "/business-brain" ? "Business Brain" : "Overview")}</span></div>
        <div className="cg-top-actions"><Link href="/nexa" className="cg-search-trigger">✳ <span>Ask NEXA</span></Link><span className="cg-top-avatar">{(email[0] || "U").toUpperCase()}</span></div>
      </header>
      <div className="cg-content">{children}</div>
    </div>
    <nav className="cg-mobile-bottom-nav" aria-label="Main navigation">
      <Link href="/dashboard" className={pathname === "/dashboard" ? "is-active" : ""}><span>⌂</span><span>Overview</span></Link>
      <Link href="/nexa" className={pathname === "/nexa" ? "is-active" : ""}><span>✳</span><span>NEXA</span></Link>
      <Link href="/growthpilot" className={pathname.startsWith("/growthpilot") || pathname === "/discover" || pathname === "/partnerlink" ? "is-active" : ""}><span>↗</span><span>Grow</span></Link>
      <Link href="/guardian" className={pathname.startsWith("/guardian") || pathname === "/pulse" || pathname.startsWith("/automation") ? "is-active" : ""}><span>⬡</span><span>Operate</span></Link>
    </nav>
  </div>;
}
