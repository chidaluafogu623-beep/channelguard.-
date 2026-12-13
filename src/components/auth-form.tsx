"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function GoogleMark() {
  return <svg viewBox="0 0 48 48" width="19" height="19" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.7a12 12 0 0 1 0-7.4V15H5.9a20 20 0 0 0 0 17.9l6.9-5.2Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.3c1.6-4.7 6-8.2 11.2-8.2Z"/></svg>;
}

async function resolveDestination(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data: workspace, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[CHANNELGUARD AUTH] workspace lookup failed", error);
    throw new Error("We couldn't verify your workspace. Please try again.");
  }
  const destination = workspace ? "/dashboard" : "/onboarding";
  return destination;
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        // Clear any previous browser session so a new signup cannot inherit another workspace.
        const { data: current } = await supabase.auth.getSession();
        if (current.session) {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) throw new Error("Please sign out of the previous account before creating a new one.");
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) {
          if (/already registered|already exists|user already/i.test(error.message)) {
            setMessage("An account with this email already exists. Sign in instead.");
            return;
          }
          throw error;
        }
        if (data.session && data.user) {
          const target = await resolveDestination(supabase, data.user.id);
          router.replace(target);
          router.refresh();
        } else {
          setMessage("Check your email to confirm your account, then sign in.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData.session || !data.user) {
          throw new Error("Your session could not be established. Please try signing in again.");
        }
        const target = await resolveDestination(supabase, sessionData.session.user.id);
        router.replace(target);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setGoogleBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google sign-in could not be started.");
      setGoogleBusy(false);
    }
  }

  return <div className="auth-form">
    <button type="button" className="auth-google" onClick={signInWithGoogle} disabled={googleBusy || busy}><GoogleMark /><span>{googleBusy ? "Connecting to Google…" : "Continue with Google"}</span></button>
    <div className="auth-divider"><span/> <span>OR CONTINUE WITH EMAIL</span> <span/></div>
    <form onSubmit={submit} className="auth-fields">
      <div className="auth-field"><label htmlFor="email">Email address</label><input className="auth-input" id="email" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="auth-field"><label htmlFor="password">Password</label><input className="auth-input" id="password" type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="At least 8 characters" required value={password} onChange={e => setPassword(e.target.value)} />{mode === "login" && <Link className="auth-forgot-link" href="/forgot-password">Forgot password?</Link>}</div>
      {message && <p role="status" className="auth-message">{message}</p>}
      <button className="auth-submit" disabled={busy || googleBusy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
      <p className="auth-switch">{mode === "signup" ? "Already have an account? " : "New to CHANNELGUARD? "}<Link href={mode === "signup" ? "/login" : "/signup"}>{mode === "signup" ? "Log in" : "Create an account"}</Link></p>
    </form>
  </div>;
}
