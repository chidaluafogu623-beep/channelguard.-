"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [sent,setSent]=useState(false);

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);setMessage("");
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{
        redirectTo:`${window.location.origin}/auth/callback?next=/reset-password`
      });
      if(error)throw error;
      setSent(true);
      setMessage("If an account exists for that email, a password reset link will arrive shortly. Check your inbox and spam folder.");
    } catch(error) {
      setMessage(error instanceof Error?error.message:"We couldn't request a reset link. Please try again.");
    } finally {setBusy(false);}
  }

  return <main className="auth-page"><div className="auth-page-brand"><Link href="/" className="auth-logo">CHANNELGUARD</Link></div>
    <section className="auth-card"><div className="auth-heading"><p className="auth-kicker">ACCOUNT RECOVERY</p><h1>Reset your password</h1><p>Enter the email address linked to your ChannelGuard account.</p></div>
      <form className="auth-fields" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="recovery-email">Email address</label><input className="auth-input" id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
        {message&&<p role="status" className="auth-message">{message}</p>}
        <button className="auth-submit" disabled={busy||sent}>{busy?"Sending link…":sent?"Link requested":"Send reset link"}</button>
      </form>
      <p className="auth-switch"><Link href="/login">Back to sign in</Link></p>
    </section></main>;
}
