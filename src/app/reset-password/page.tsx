"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [saved,setSaved]=useState(false);
  const router=useRouter();

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setMessage("");
    if(password!==confirm){setMessage("Your passwords do not match.");return;}
    if(password.length<8){setMessage("Choose a password with at least 8 characters.");return;}
    setBusy(true);
    try {
      const supabase=createClient();
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError||!session)throw new Error("This reset link is invalid or has expired. Request a new password reset link.");
      const {error}=await supabase.auth.updateUser({password});
      if(error)throw error;
      setSaved(true);
      setMessage("Your password has been updated. You can now sign in with your new password.");
      window.setTimeout(()=>{router.replace("/dashboard");router.refresh();},900);
    } catch(error) {
      setMessage(error instanceof Error?error.message:"We couldn't update your password. Request a new reset link.");
    } finally {setBusy(false);}
  }

  return <main className="auth-page"><div className="auth-page-brand"><Link href="/" className="auth-logo">CHANNELGUARD</Link></div>
    <section className="auth-card"><div className="auth-heading"><p className="auth-kicker">ACCOUNT RECOVERY</p><h1>Choose a new password</h1><p>Use at least 8 characters for your new password.</p></div>
      <form className="auth-fields" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="new-password">New password</label><input className="auth-input" id="new-password" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={e=>setPassword(e.target.value)}/></div>
        <div className="auth-field"><label htmlFor="confirm-password">Confirm new password</label><input className="auth-input" id="confirm-password" type="password" minLength={8} autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></div>
        {message&&<p role={saved?"status":"alert"} className="auth-message">{message}</p>}
        <button className="auth-submit" disabled={busy||saved}>{busy?"Updating password…":saved?"Password updated":"Update password"}</button>
      </form>
      {!saved&&<p className="auth-switch"><Link href="/forgot-password">Request another reset link</Link></p>}
    </section></main>;
}
