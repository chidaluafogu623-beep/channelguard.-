import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NexaChat } from "@/components/nexa-chat";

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
    .order("created_at", { ascending: true })
    .limit(40);

  return <main className="shell"><div className="container">
    <header className="topbar"><Link href="/dashboard" className="brand">CHANNEL<span>GUARD</span></Link><Link href="/dashboard" className="muted">← Command Centre</Link></header>
    <section style={{padding:"34px 0 20px"}}>
      <p style={{color:"var(--cyan)",fontWeight:700,letterSpacing:".14em"}}>PERSONAL BUSINESS AI</p>
      <h1 style={{fontSize:40,margin:"8px 0"}}>Meet NEXA.</h1>
      <p className="muted">Your business-aware AI operator for {business.name}.</p>
    </section>
    <NexaChat businessId={business.id} businessName={business.name} initialMessages={messages ?? []} />
  </div></main>;
}
