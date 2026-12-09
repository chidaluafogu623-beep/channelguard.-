"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const types = ["Ecommerce / dropshipping", "Affiliate marketing", "Digital products", "Courses / education", "Freelancing / professional services", "AI services", "Other online business"];

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [type, setType] = useState(types[0]);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    let active = true;
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/login"); return; }
      const { data: business, error } = await supabase.from("businesses").select("name,business_type,description").eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (error) { if (active) setError(error.message); }
      else if (business) {
        setName(business.name);
        setType(business.business_type);
        setDescription(business.description || "");
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Your session has expired. Please sign in again.");
      const { data: existing, error: lookupError } = await supabase.from("businesses").select("id").eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (lookupError) throw lookupError;
      const values = { name: name.trim(), business_type: type, description: description.trim(), onboarding_completed: true, updated_at: new Date().toISOString() };
      const result = existing
        ? await supabase.from("businesses").update(values).eq("id", existing.id).eq("owner_id", user.id)
        : await supabase.from("businesses").insert({ ...values, owner_id: user.id });
      if (result.error) throw result.error;
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save business.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="auth-loading" role="status"><span className="auth-spinner"/>Checking your workspace…</div>;

  return <form className="setup-form" onSubmit={submit}>
    <div className="auth-field"><label htmlFor="business-name">Business name</label><input className="auth-input" id="business-name" placeholder="e.g. Evercrest Studio" required value={name} onChange={e => setName(e.target.value)} /></div>
    <div className="auth-field"><label htmlFor="business-type">Business type</label><select className="auth-input auth-select" id="business-type" value={type} onChange={e => setType(e.target.value)}>{types.map(t => <option key={t}>{t}</option>)}</select></div>
    <div className="auth-field"><label htmlFor="description">What do you sell or provide? <span>(optional)</span></label><textarea className="auth-input auth-textarea" id="description" rows={4} placeholder="Describe your products or services…" value={description} onChange={e => setDescription(e.target.value)} /></div>
    {error && <p role="alert" className="auth-message">{error}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Saving workspace…" : "Save business workspace"}</button>
  </form>;
}
