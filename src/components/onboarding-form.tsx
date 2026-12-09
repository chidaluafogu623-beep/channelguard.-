"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const types = ["Ecommerce / dropshipping", "Affiliate marketing", "Digital products", "Courses / education", "Freelancing / professional services", "AI services", "Other online business"];

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [type, setType] = useState(types[0]);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("businesses").insert({ owner_id: user.id, name, business_type: type, description });
      if (error) throw error;
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save business.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="setup-form" onSubmit={submit}>
    <div className="auth-field"><label htmlFor="business-name">Business name</label><input className="auth-input" id="business-name" placeholder="e.g. Evercrest Studio" required value={name} onChange={e => setName(e.target.value)} /></div>
    <div className="auth-field"><label htmlFor="business-type">Business type</label><select className="auth-input auth-select" id="business-type" value={type} onChange={e => setType(e.target.value)}>{types.map(t => <option key={t}>{t}</option>)}</select></div>
    <div className="auth-field"><label htmlFor="description">What do you sell or provide? <span>(optional)</span></label><textarea className="auth-input auth-textarea" id="description" rows={4} placeholder="Describe your products or services…" value={description} onChange={e => setDescription(e.target.value)} /></div>
    {error && <p role="alert" className="auth-message">{error}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Creating workspace…" : "Create business workspace"}</button>
  </form>;
}