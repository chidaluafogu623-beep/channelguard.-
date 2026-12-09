import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NexaChat } from "@/components/nexa-chat";

function NexaBrand({small=false}:{small?:boolean}) {
  return <span className={small ? "nexa-brand-mark nexa-brand-mark-small" : "nexa-brand-mark"} aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M10 36V12L38 36V12" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M17 29.8 24 23.8 31 17.8" stroke="#0b1513" strokeWidth="2.1" strokeLinecap="round"/><circle cx="38" cy="12" r="4" fill="#D2F1E2"/><circle cx="10" cy="36" r="3" fill="#D2F1E2"/></svg></span>;
}

export default async function NexaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: businesses } = await supabase
    .from("businesses")
    .select("id,name,business_type,description")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });
  if (!businesses?.length) redirect("/onboarding");

  const business = businesses[0];
  const { data: messages } = await supabase
    .from("nexa_messages")
    .select("id,role,content,created_at")
    .eq("business_id", business.id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);
  messages?.reverse();

  return <main className="shell nexa-shell"><div className="container nexa-page-container">
    <header className="topbar nexa-page-topbar">
      <Link href="/dashboard" className="brand cg-nexa-brand"><span className="cg-symbol" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 2.5 25.2 14.8 37.5 20l-12.3 5.2L20 37.5l-5.2-12.3L2.5 20l12.3-5.2L20 2.5Z" stroke="currentColor" strokeWidth="1.8"/><path d="M20 11.5 23.4 16.6 28.5 20l-5.1 3.4L20 28.5l-3.4-5.1L11.5 20l5.1-3.4L20 11.5Z" fill="currentColor"/></svg></span>CHANNEL<span>GUARD</span></Link>
      <div className="nexa-topbar-right"><span className="nexa-topbar-status"><i/> AI WORKSPACE</span><Link href="/dashboard" className="nexa-back-link">← Command Centre</Link></div>
    </header>
    <section className="nexa-page-hero">
      <div className="nexa-hero-copy">
        <div className="nexa-hero-kicker"><NexaBrand small/> <span>EXCLUSIVE AI WORKSPACE</span></div>
        <h1>Meet your unfair<br/><em>growth advantage.</em></h1>
        <p>NEXA is your private AI business partner — built to understand your business, challenge assumptions and turn complexity into clear next moves.</p>
      </div>
      <div className="nexa-hero-side">
        <div className="nexa-hero-monogram"><NexaBrand/><span>N</span></div>
        <span className="nexa-hero-side-label">INTELLIGENCE THAT MOVES<br/>YOUR BUSINESS FORWARD</span>
      </div>
    </section>
    <div className="nexa-capabilities">
      <div><span>01</span><strong>Understand</strong><small>Business-aware context</small></div>
      <div><span>02</span><strong>Diagnose</strong><small>Find the real bottleneck</small></div>
      <div><span>03</span><strong>Advance</strong><small>Turn insight into action</small></div>
    </div>
    <NexaChat businessId={business.id} businessName={business.name} initialMessages={messages ?? []} />
    <footer className="nexa-page-footer"><span>CHANNELGUARD / NEXA</span><span>PRIVATE WORKSPACE · {business.name.toUpperCase()}</span></footer>
  </div></main>;
}