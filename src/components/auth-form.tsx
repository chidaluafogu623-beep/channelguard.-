"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const router=useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase=createClient();
      if(mode==="signup") {
        const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:`${window.location.origin}/auth/callback`}});
        if(error) throw error;
        if(data.session) router.push("/onboarding"); else setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error; router.push("/dashboard"); router.refresh();
      }
    } catch(error) { setMessage(error instanceof Error?error.message:"Something went wrong."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="panel" style={{marginTop:24}}>
    <div className="field"><label className="label" htmlFor="email">Email address</label><input className="input" id="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div>
    <div className="field"><label className="label" htmlFor="password">Password</label><input className="input" id="password" type="password" minLength={8} autoComplete={mode==="signup"?"new-password":"current-password"} required value={password} onChange={e=>setPassword(e.target.value)} /></div>
    {message&&<p role="status" className="muted">{message}</p>}
    <button className="btn primary" disabled={busy} style={{width:"100%"}}>{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"}</button>
    <p className="muted" style={{marginBottom:0}}>{mode==="signup"?"Already registered? ":"New to CHANNELGUARD? "}<Link href={mode==="signup"?"/login":"/signup"} style={{color:"var(--cyan)"}}>{mode==="signup"?"Log in":"Create an account"}</Link></p>
  </form>;
}
