"use client";

import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

const types=["Ecommerce / dropshipping","Affiliate marketing","Digital products","Courses / education","Freelancing / professional services","AI services","Other online business"];

export function SettingsForm({business,email}:{business:{id:string;name:string;business_type:string;description:string};email:string}) {
  const [name,setName]=useState(business.name);
  const [type,setType]=useState(business.business_type);
  const [description,setDescription]=useState(business.description||"");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [success,setSuccess]=useState(false);
  const router=useRouter();

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");setSuccess(false);
    try {
      const supabase=createClient();
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError||!user)throw new Error("Your session has expired. Please sign in again.");
      const {error}=await supabase.from("businesses").update({
        name:name.trim(),business_type:type,description:description.trim(),updated_at:new Date().toISOString()
      }).eq("id",business.id).eq("owner_id",user.id);
      if(error)throw error;
      setSuccess(true);setMessage("Your business profile has been saved.");router.refresh();
    } catch(error) {
      setMessage(error instanceof Error?error.message:"We couldn't save your settings. Please try again.");
    } finally {setBusy(false);}
  }

  return <div className="cg-settings-stack">
    <section className="cg-coming-panel cg-settings-panel">
      <div className="cg-overline">ACCOUNT</div><h2>Sign-in email</h2><p>This is the email currently associated with your account.</p>
      <div className="cg-settings-readonly">{email||"No email available"}</div>
    </section>
    <section className="cg-coming-panel cg-settings-panel">
      <div className="cg-overline">BUSINESS PROFILE</div><h2>Workspace details</h2><p>Keep your business information accurate so NEXA can use the right context.</p>
      <form className="setup-form" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="settings-business-name">Business name</label><input className="auth-input" id="settings-business-name" required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></div>
        <div className="auth-field"><label htmlFor="settings-business-type">Business type</label><select className="auth-input auth-select" id="settings-business-type" value={type} onChange={e=>setType(e.target.value)}>{!types.includes(type)&&<option>{type}</option>}{types.map(t=><option key={t}>{t}</option>)}</select></div>
        <div className="auth-field"><label htmlFor="settings-business-description">Business description</label><textarea className="auth-input auth-textarea" id="settings-business-description" rows={4} maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe what your business sells or provides."/></div>
        {message&&<p role={success?"status":"alert"} className="auth-message">{message}</p>}
        <button className="auth-submit" disabled={busy}>{busy?"Saving…":"Save changes"}</button>
      </form>
    </section>
    <p className="cg-settings-note">Password changes are handled through <Link href="/forgot-password">account recovery</Link>. Connected services, billing and workspace membership controls will be added when those systems are implemented.</p>
  </div>;
}
