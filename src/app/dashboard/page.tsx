import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceNav } from "@/components/workspace-nav";

function Arrow(){return <span aria-hidden="true">↗</span>}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: businesses, error } = await supabase.from("businesses").select("id,name,business_type,description,created_at").eq("owner_id",user.id).order("created_at",{ascending:false});
  if (error) throw new Error("Could not load your business workspace.");
  if (!businesses?.length) redirect("/onboarding");
  const business=businesses[0];
  return <WorkspaceNav email={user.email || "Account"}>
    <main className="cg-dashboard">
      <div className="cg-page-heading"><div><div className="cg-overline"><span className="cg-live-dot"/> YOUR COMMAND CENTRE</div><h1>Good to have you back.</h1><p>One clear view of your business. One smarter move at a time.</p></div><div className="cg-heading-actions"><span className="cg-date-chip">◷ &nbsp;Workspace overview</span><Link href="/nexa" className="cg-primary-button"><span>✳</span> Ask NEXA <Arrow/></Link></div></div>
      <section className="cg-business-strip"><div className="cg-business-icon">{business.name.slice(0,1).toUpperCase()}</div><div className="cg-business-meta"><small>ACTIVE BUSINESS</small><strong>{business.name}</strong><span>{business.business_type}{business.description ? " · "+business.description : ""}</span></div><span className="cg-plan-chip">FREE WORKSPACE</span><Link href="/settings" className="cg-quiet-link">Manage workspace <Arrow/></Link></section>
      <section className="cg-section-heading"><div><h2>Your business, at a glance</h2><p>Your workspace is ready. Connect the tools you use to unlock live insights.</p></div><span className="cg-muted-tag">LIVE DATA WILL APPEAR HERE</span></section>
      <section className="cg-metric-grid">
        <article className="cg-metric"><div><span>Revenue</span><i>↗</i></div><strong>—</strong><small>Connect a sales channel to track revenue</small></article>
        <article className="cg-metric"><div><span>Customers</span><i>◎</i></div><strong>—</strong><small>Customer insights appear when connected</small></article>
        <article className="cg-metric"><div><span>Products & offers</span><i>◈</i></div><strong>—</strong><small>Add your offers to start analysing them</small></article>
        <article className="cg-metric"><div><span>Growth health</span><i>⌁</i></div><strong className="cg-health">Not assessed</strong><small>NEXA can help establish your baseline</small></article>
      </section>
      <section className="cg-main-grid">
        <article className="cg-nexa-panel"><div className="cg-nexa-panel-top"><span className="cg-nexa-mini">✳</span><span className="cg-overline">YOUR AI GROWTH OPERATOR</span><span className="cg-available"><i/> READY</span></div><h2>Make your next move<br/><em>count.</em></h2><p>NEXA helps you find the real growth bottleneck, sharpen your offer and decide what to do next—using the context you share about your business.</p><Link href="/nexa" className="cg-nexa-cta">Start a conversation <Arrow/></Link><div className="cg-nexa-foot">BUSINESS-AWARE · PRIVATE TO YOUR WORKSPACE</div></article>
        <article className="cg-activity-panel"><div className="cg-panel-heading"><div><h3>Recommended starting points</h3><p>Build the context behind better decisions.</p></div><span>•••</span></div><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon">◈</span><span><b>Define your best customer</b><small>Clarify who your offer is built for.</small></span><Arrow/></Link><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon">↗</span><span><b>Review your offer</b><small>Find what makes it worth choosing.</small></span><Arrow/></Link><Link href="/nexa" className="cg-action-row"><span className="cg-action-icon">⌁</span><span><b>Build an acquisition plan</b><small>Choose a practical route to customers.</small></span><Arrow/></Link><div className="cg-activity-note">No activity to show yet. Your workspace will build a useful history as you work.</div></article>
      </section>
      <section className="cg-tools-heading"><div><h2>Explore your workspace</h2><p>Your business tools, organised around the work.</p></div><Link href="/nexa">Open NEXA <Arrow/></Link></section>
      <section className="cg-tool-grid">
        <Link href="/nexa" className="cg-tool-card"><span>✳</span><b>NEXA</b><small>Business intelligence</small><Arrow/></Link>
        <article className="cg-tool-card is-soon"><span>↗</span><b>GrowthPilot</b><small>Campaigns & acquisition</small><em>IN DEVELOPMENT</em></article>
        <article className="cg-tool-card is-soon"><span>◈</span><b>Discover</b><small>Customer marketplace</small><em>IN DEVELOPMENT</em></article>
        <article className="cg-tool-card is-soon"><span>⌘</span><b>PartnerLink</b><small>Creators & affiliates</small><em>IN DEVELOPMENT</em></article>
        <article className="cg-tool-card is-soon"><span>⬡</span><b>Guardian</b><small>Business protection</small><em>IN DEVELOPMENT</em></article>
        <article className="cg-tool-card is-soon"><span>⌁</span><b>Pulse</b><small>Analytics & insights</small><em>IN DEVELOPMENT</em></article>
      </section>
      <footer className="cg-dashboard-footer"><span>CHANNELGUARD</span><span>BUILT FOR CLEARER DECISIONS.</span></footer>
    </main>
  </WorkspaceNav>;
}
