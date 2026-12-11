import Link from "next/link";

export default function TermsPage() {
  return <main className="auth-page">
    <section className="auth-card">
      <p className="auth-kicker">CHANNELGUARD / LEGAL</p>
      <h1>Terms of Use</h1>
      <p><strong>Draft — not yet effective.</strong> These terms are a working draft and must be reviewed and approved before ChannelGuard is offered as a production service.</p>
      <h2>Using the service</h2>
      <p>ChannelGuard is being developed as a business growth and operations workspace. Features may be incomplete, changed, unavailable, or clearly marked as in development. Do not rely on an unfinished feature as if it has completed an action.</p>
      <h2>Your account and workspace</h2>
      <p>You are responsible for keeping your sign-in credentials secure and for ensuring that information you submit to your workspace is accurate and that you have the right to provide it.</p>
      <h2>AI-generated assistance</h2>
      <p>NEXA and other AI-assisted features may produce inaccurate, incomplete, or outdated suggestions. Review outputs before using them in business, advertising, financial, legal, or customer-facing decisions. AI output is not a guarantee of results or professional advice.</p>
      <h2>Acceptable use</h2>
      <p>Do not use ChannelGuard to break the law, mislead customers, violate third-party rights, distribute harmful content, or interfere with the service or other users.</p>
      <h2>Changes and contact</h2>
      <p>Final terms, payment terms, cancellation rules, liability provisions, governing law, and a support contact will be added after legal review and before paid launch.</p>
      <Link href="/login">Back to sign in</Link>
    </section>
  </main>;
}
