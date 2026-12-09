"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (data.session) router.push("/onboarding");
        else setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/dashboard");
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

  return (
    <div className="auth-form">
      <button
        type="button"
        className="auth-google"
        onClick={signInWithGoogle}
        disabled={googleBusy || busy}
        
      >
        {googleBusy ? "Connecting to Google…" : "Continue with Google"}
      </button>
      <div className="auth-divider">
        <span />
        <span>OR CONTINUE WITH EMAIL</span>
        <span style={{ height: 1, flex: 1, background: "var(--border, #334155)" }} />
      </div>
      <form onSubmit={submit} className="auth-fields">
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input className="auth-input" id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} required value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        {message && <p role="status" className="muted">{message}</p>}
        <button className="auth-submit" disabled={busy || googleBusy}>
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
        <p className="auth-switch">
          {mode === "signup" ? "Already registered? " : "New to CHANNELGUARD? "}
          <Link href={mode === "signup" ? "/login" : "/signup"} >
            {mode === "signup" ? "Log in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
