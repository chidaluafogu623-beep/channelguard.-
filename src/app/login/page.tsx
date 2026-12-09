import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

function BrandMark() {
  return <span className="login-mark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 3.5 24.2 15.8 36.5 20l-12.3 4.2L20 36.5l-4.2-12.3L3.5 20l12.3-4.2L20 3.5Z" stroke="currentColor" strokeWidth="1.6"/><circle cx="20" cy="20" r="4.2" fill="currentColor"/></svg></span>;
}

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Link href="/" className="auth-brand"><BrandMark /><span>CHANNEL<span>GUARD</span></span></Link>
        <div className="auth-story-copy">
          <div className="auth-eyebrow"><span /> YOUR BUSINESS. IN SYNC.</div>
          <h1>Every part of your business.<br/><em>Moving forward.</em></h1>
          <p>One intelligent workspace to understand your business, find opportunities and build sustainable growth.</p>
          <div className="auth-feature-list">
            <div><span className="auth-feature-icon">✳</span><span><b>Think clearly</b><small>NEXA understands your business and helps you make better moves.</small></span></div>
            <div><span className="auth-feature-icon">↗</span><span><b>Grow deliberately</b><small>Turn insight into focused marketing and customer acquisition.</small></span></div>
            <div><span className="auth-feature-icon">⌁</span><span><b>Stay in control</b><small>Bring your operations and performance into one view.</small></span></div>
          </div>
        </div>
        <div className="auth-story-foot">THE AI GROWTH OPERATOR FOR EVERY ONLINE BUSINESS</div>
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand"><Link href="/" className="auth-brand"><BrandMark/><span>CHANNEL<span>GUARD</span></span></Link></div>
        <div className="auth-card-wrap">
          <div className="auth-card-heading"><div className="auth-eyebrow">YOUR WORKSPACE AWAITS</div><h2>Welcome back.</h2><p>Sign in to pick up where your business left off.</p></div>
          <AuthForm mode="login" />
          <p className="auth-legal">By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
        </div>
        <div className="auth-bottom"><span>© {new Date().getFullYear()} CHANNELGUARD</span><Link href="/">Back to website <span>↗</span></Link></div>
      </section>
    </main>
  );
}
