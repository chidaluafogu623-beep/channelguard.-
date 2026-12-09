import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/signout-button";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: businesses, error } = await supabase
    .from("businesses")
    .select("id,name,business_type,description,created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load your business workspace.");
  if (!businesses?.length) redirect("/onboarding");
  const business = businesses[0];

  return <main className="shell"><div className="container">
    <header className="topbar"><Link href="/" className="brand">CHANNEL<span>GUARD</span></Link><div style={{display:"flex",gap:14,alignItems:"center"}}><span className="muted">{user.email}</span><SignOutButton /></div></header>
    <section style={{padding:"44px 0 28px"}}><p style={{color:"var(--cyan)",fontWeight:700,letterSpacing:".14em"}}>COMMAND CENTRE</p><h1 style={{fontSize:42,margin:"8px 0"}}>Welcome to your workspace.</h1><p className="muted">Your business workspace is connected. Start with NEXA, your business-aware AI assistant.</p></section>
    <section className="panel"><p className="muted">YOUR BUSINESS</p><h2>{business.name}</h2><p className="muted">{business.business_type}</p>{business.description&&<p>{business.description}</p>}</section>
    <section className="grid three" style={{marginTop:18}}>
      <Link href="/nexa" className="panel" style={{borderColor:"var(--cyan)"}}><h2>NEXA</h2><p className="muted">Your business AI assistant</p><small style={{color:"var(--cyan)"}}>Open assistant →</small></Link>
      {[["GrowthPilot","Marketing workspace"],["Guardian","Business monitoring"],["Discover","Customer marketplace"],["PartnerLink","Affiliate partner network"],["Pulse","Business analytics"]].map(([name,desc])=><article className="panel" key={name}><h2>{name}</h2><p className="muted">{desc}</p><small style={{color:"var(--muted)"}}>Coming later</small></article>)}
    </section>
  </div></main>;
}
