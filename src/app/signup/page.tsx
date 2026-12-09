import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

function BrandMark() { return <Link href="/" className="auth-logo"><svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="13" fill="#B9E8D2"/><path d="M24 10.5 35 15v8.2c0 7.2-4.6 12.3-11 15.1-6.4-2.8-11-7.9-11-15.1V15l11-4.5Z" stroke="#18372D" stroke-width="2.5" stroke-linejoin="round"/><path d="m18.7 23.8 3.5 3.5 7.2-7.4" stroke="#18372D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>CHANNELGUARD</span></Link>; }

export default function SignupPage() {
  return <main className="auth-page">
    <div className="auth-page-brand"><BrandMark /></div>
    <section className="auth-card">
      <div className="auth-heading"><p className="auth-kicker">GET STARTED</p><h1>Create your account</h1><p>Set up your account and bring your business into focus.</p></div>
      <AuthForm mode="signup" />
      <p className="auth-footnote">By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
    </section>
    <Link href="/" className="auth-back-link">← Back to CHANNELGUARD</Link>
  </main>;
}