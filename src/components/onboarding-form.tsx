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

      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      console.error("[CHANNELGUARD SETUP SAVE] failed", e);
      setError(e && typeof e === "object" && "message" in e
        ? describeSupabaseError(e as { message?: string; code?: string; details?: string; hint?: string })
        : "Unable to save business. Please try again.");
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
