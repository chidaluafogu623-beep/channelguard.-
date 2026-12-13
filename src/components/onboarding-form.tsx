"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const types = ["Ecommerce / dropshipping", "Affiliate marketing", "Digital products", "Courses / education", "Freelancing / professional services", "AI services", "Other online business"];

function describeSupabaseError(error: { code?: string }) {
  if (error.code === "23505") {
    return "A workspace with these details already exists. Refresh the page and try again.";
  }
  if (error.code === "42501") {
    return "Your account could not save this workspace. Please sign in again and retry.";
  }
  return "We couldn't save or load your workspace. Please try again. If the problem continues, contact support.";
}

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [type, setType] = useState(types[0]);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"business" | "store">("business");
  const [provider, setProvider] = useState("shopify");
  const [storeUrl, setStoreUrl] = useState("");
  const [storeBusy, setStoreBusy] = useState(false);
  const [storeNotice, setStoreNotice] = useState("");
  const [storeEndpoint, setStoreEndpoint] = useState("");
  const [storeSecret, setStoreSecret] = useState("");
  const router = useRouter();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
          router.replace("/login");
          return;
        }

        const { data: workspace, error: lookupError } = await supabase
          .from("businesses")
          .select("id,name,business_type,description")
          .eq("owner_id", session.user.id)
          .maybeSingle();

        if (lookupError) throw lookupError;
        if (workspace) {
          setName(workspace.name || "");
          setType(workspace.business_type || types[0]);
          setDescription(workspace.description || "");
          router.replace("/dashboard");
          return;
        }
      } catch (e) {
        console.error("[CHANNELGUARD SETUP LOAD] failed", e);
        if (active) setError(e && typeof e === "object" && "message" in e
          ? describeSupabaseError(e as { message?: string; code?: string; details?: string; hint?: string })
          : "Could not load your workspace.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) throw new Error("Your session has expired. Please sign in again.");

      const userId = session.user.id;
      const values = {
        name: name.trim(),
        business_type: type,
        description: description.trim(),
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      };

      // Read first, then update the owned row or create it. This avoids relying
      // on PostgREST's ON CONFLICT inference for the owner_id unique index.
      const { data: existing, error: lookupError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", userId)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existing) {
        const { error: updateError } = await supabase
          .from("businesses")
          .update(values)
          .eq("id", existing.id)
          .eq("owner_id", userId);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("businesses")
          .insert({ ...values, owner_id: userId });
        if (insertError) throw insertError;
      }

      const { data: verified, error: verifyError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", userId)
        .maybeSingle();

      if (verifyError) throw verifyError;
      if (!verified) throw new Error("The save request completed, but your workspace could not be read back. Check the businesses table SELECT policy.");

      setStep("store");
    } catch (e) {
      console.error("[CHANNELGUARD SETUP SAVE] failed", e);
      setError(e && typeof e === "object" && "message" in e
        ? describeSupabaseError(e as { message?: string; code?: string; details?: string; hint?: string })
        : "Unable to save business. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function connectStore() {
    setStoreBusy(true); setError(""); setStoreNotice("");
    try {
      const response = await fetch("/api/integrations/stores/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, store_url: storeUrl.trim() || undefined }) });
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error || "Store connection could not be created.");
      setStoreEndpoint(payload.connection?.webhook_url || "");
      setStoreSecret(payload.secret || "");
      setStoreNotice("Connection created. Save these details; the secret is only shown once.");
    } catch (e) { setError(e instanceof Error ? e.message : "Store connection failed."); }
    finally { setStoreBusy(false); }
  }

  if (loading) return <div className="auth-loading" role="status"><span className="auth-spinner"/>Checking your workspace…</div>;
  if (step === "store") return <section className="setup-form">
    <p className="auth-kicker">STEP 2 OF 2 · CONNECT YOUR STORE</p>
    <h2>Bring your store data into ChannelGuard</h2>
    <p>Connect an existing store now so Business Brain can organise your products and incoming sales events. You can skip and connect it later.</p>
    <div className="auth-field"><label htmlFor="store-platform">Store platform</label><select id="store-platform" className="auth-input auth-select" value={provider} onChange={e => setProvider(e.target.value)}>{[["shopify","Shopify"],["woocommerce","WooCommerce"],["wix","Wix"],["squarespace","Squarespace"],["bigcommerce","BigCommerce"],["magento","Adobe Commerce / Magento"],["ecwid","Ecwid"],["custom","Custom-built store"],["other","Other platform"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div>
    <div className="auth-field"><label htmlFor="store-url">Store URL</label><input id="store-url" type="url" className="auth-input" placeholder="https://yourstore.com" value={storeUrl} onChange={e => setStoreUrl(e.target.value)} /></div>
    {error && <p role="alert" className="auth-message">{error}</p>}
    {storeNotice && <p role="status" className="cg-brain-notice">{storeNotice}</p>}
    {storeEndpoint && <div className="cg-selar-setup"><p><b>Webhook URL</b></p><div className="cg-selar-copy"><code>{storeEndpoint}</code></div><p><b>Webhook secret — save it now</b></p><div className="cg-selar-copy"><code>{storeSecret}</code></div><p>In your store platform&apos;s webhook settings, send paid-order events to this URL and include the secret as <code>Authorization: Bearer YOUR_SECRET</code>. You can finish the setup later from Business Brain.</p><button type="button" className="auth-submit" onClick={() => { router.replace("/dashboard"); router.refresh(); }}>Continue to Business Brain</button></div>}
    {!storeEndpoint && <button type="button" className="auth-submit" disabled={storeBusy} onClick={() => void connectStore()}>{storeBusy ? "Creating connection…" : "Connect my store"}</button>}
    <button type="button" className="auth-back-link" onClick={() => { router.replace("/dashboard"); router.refresh(); }}>Skip for now</button>
  </section>;

  return <form className="setup-form" onSubmit={submit}>
    <div className="auth-field"><label htmlFor="business-name">Business name</label><input className="auth-input" id="business-name" placeholder="e.g. Evercrest Studio" required value={name} onChange={e => setName(e.target.value)} /></div>
    <div className="auth-field"><label htmlFor="business-type">Business type</label><select className="auth-input auth-select" id="business-type" value={type} onChange={e => setType(e.target.value)}>{types.map(t => <option key={t}>{t}</option>)}</select></div>
    <div className="auth-field"><label htmlFor="description">What do you sell or provide? <span>(optional)</span></label><textarea className="auth-input auth-textarea" id="description" rows={4} placeholder="Describe your products or services…" value={description} onChange={e => setDescription(e.target.value)} /></div>
    {error && <p role="alert" className="auth-message">{error}</p>}
    <button className="auth-submit" disabled={busy || loading}>{busy ? "Saving workspace…" : "Save business workspace"}</button>
  </form>;
}
