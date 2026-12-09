import Link from "next/link";

export default function PrivacyPage() {
  return <main className="auth-page">
    <section className="auth-card">
      <p className="auth-kicker">CHANNELGUARD / LEGAL</p>
      <h1>Privacy Information</h1>
      <p><strong>Draft — not yet effective.</strong> This page describes the categories of information the current foundation is designed to process. A complete privacy notice, retention schedule, lawful-basis assessment, processor list, and contact details must be approved before production launch.</p>
      <h2>Information you provide</h2>
      <p>The current application may process account information, business or workspace names, business type and description, and messages you submit to NEXA.</p>
      <h2>How information is used</h2>
      <p>Information is used to authenticate accounts, provide workspace functionality, store business context and conversation history, and generate responses to requests made through NEXA.</p>
      <h2>AI processing</h2>
      <p>When NEXA is enabled, relevant workspace details and the conversation context are sent from the server to the configured AI provider to generate a response. Do not submit passwords, payment-card details, sensitive personal information, or confidential third-party information.</p>
      <h2>Storage and security</h2>
      <p>The current foundation uses Supabase for authentication and database storage. Access controls are implemented in the database, but no online service can promise absolute security.</p>
      <h2>Retention, rights and contact</h2>
      <p>Data retention periods, account deletion and export procedures, applicable privacy rights, international transfers, provider details, and a privacy contact will be specified in the final notice before public launch.</p>
      <Link href="/login">Back to sign in</Link>
    </section>
  </main>;
}
