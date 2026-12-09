import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/onboarding-form";

function BrandMark() { return <Link href="/" className="auth-logo"><svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="13" fill="#B9E8D2"/><path d="M24 10.5 35 15v8.2c0 7.2-4.6 12.3-11 15.1-6.4-2.8-11-7.9-11-15.1V15l11-4.5Z" stroke="#18372D" strokeWidth="2.5" strokeLinejoin="round"/><path d="m18.7 23.8 3.5 3.5 7.2-7.4" stroke="#18372D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg><span>CHANNELGUARD</span></Link>; }

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  console.info("[CHANNELGUARD SETUP] session found", Boolean(user));
  if (authError || !user) redirect("/login");
  console.info("[CHANNELGUARD SETUP] user id", user.id);

  const { data: workspace, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[CHANNELGUARD SETUP] workspace lookup failed", error);
    throw new Error("Could not verify your existing workspace.");
  }
  console.info("[CHANNELGUARD SETUP] workspace found", Boolean(workspace));
  if (workspace) {
    console.info("[CHANNELGUARD SETUP] redirect target", "/dashboard");
    redirect("/dashboard");
  }

  return <main className="auth-page auth-setup-page">
    <div className="auth-page-brand"><BrandMark /></div>
    <section className="auth-card auth-setup-card">
      <div className="auth-heading"><p className="auth-kicker">YOUR BUSINESS STARTS HERE</p><h1>Create your workspace</h1><p>Give NEXA the context it needs to understand your business.</p></div>
      <OnboardingForm />
    </section>
    <Link href="/" className="auth-back-link">← Back to CHANNELGUARD</Link>
  </main>;
}
