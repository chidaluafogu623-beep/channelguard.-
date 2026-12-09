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
      try {
        const supabase = createClient();
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        console.info("[CHANNELGUARD SETUP FORM] session found", Boolean(session));
        if (sessionError || !session) {
          router.replace("/login");
          return;
        }
        console.info("[CHANNELGUARD SETUP FORM] user id", session.user.id);
        const { data: workspace, error: lookupError } = await supabase
          .from("businesses")
          .select("name,business_type,description")
          .eq("owner_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (lookupError) throw lookupError;
        console.info("[CHANNELGUARD SETUP FORM] workspace found", Boolean(workspace));
        if (workspace) {
          router.replace("/dashboard");
          return;
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not load your workspace.");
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
      console.info("[CHANNELGUARD SETUP SAVE] session found", true);
      console.info("[CHANNELGUARD SETUP SAVE] user id", userId);

      const values = {
        owner_id: userId,
        name: name.trim(),
        business_type: type,
        description: description.trim(),
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      };
      const { data: saved, error: saveError } = await supabase
        .from("businesses")
        .upsert(values, { onConflict: "owner_id" })
        .select("id")
        .single();
      if (saveError) throw saveError;
      console.info("[CHANNELGUARD SETUP SAVE] workspace saved", Boolean(saved));
      console.info("[CHANNELGUARD SETUP SAVE] redirect target", "/dashboard");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      console.error("[CHANNELGUARD SETUP SAVE] failed", e);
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
    <button className="auth-submit" disabled={busy || loading}>{busy ? "Saving workspace…" : "Save business workspace"}</button>
  </form>;
}
