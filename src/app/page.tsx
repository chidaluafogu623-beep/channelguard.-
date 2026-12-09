import Link from "next/link";

export default function Home() {
  return <main className="shell"><div className="container">
    <header className="topbar"><Link href="/" className="brand">CHANNEL<span>GUARD</span></Link><nav style={{display:"flex",gap:18,alignItems:"center"}}><Link href="/login">Log in</Link><Link className="btn primary" href="/signup">Get started</Link></nav></header>
    <section style={{padding:"100px 0 76px",maxWidth:780}}>
      <p style={{color:"var(--cyan)",fontWeight:700,letterSpacing:".16em"}}>THE AI GROWTH OPERATOR</p>
      <h1 style={{fontSize:"clamp(42px,7vw,72px)",lineHeight:1.05,margin:"18px 0"}}>Run your online business with <span style={{color:"var(--cyan)"}}>clarity.</span></h1>
      <p className="muted" style={{fontSize:19,lineHeight:1.7}}>CHANNELGUARD brings your business intelligence, growth planning, and operations into one command centre — built to help you make better decisions and take your next step.</p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:28}}><Link className="btn primary" href="/signup">Create your workspace</Link><Link className="btn" href="/login">Sign in</Link></div>
    </section>
    <section className="grid three" style={{paddingBottom:80}}>
      {[["NEXA","Your business-aware AI assistant."],["GrowthPilot","Practical marketing and customer acquisition workspace."],["Guardian","A foundation for monitoring business health."]].map(([title,body])=><article className={`panel home-feature home-feature-${title.toLowerCase()}`} key={title}>{title === "NEXA" && <span className="home-nexa-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M10 36V12L38 36V12" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="38" cy="12" r="4" fill="#e4ffe9"/><circle cx="10" cy="36" r="3" fill="#e4ffe9"/></svg></span>}<h2>{title}</h2><p className="muted">{body}</p>{title === "NEXA" ? <Link className="home-nexa-link" href="/nexa">Chat with NEXA <span>↗</span></Link> : <small className="muted">Product roadmap</small>}</article>)}
    </section>
    <footer className="muted" style={{borderTop:"1px solid var(--line)",padding:"24px 0"}}>CHANNELGUARD · Knowledge for better business decisions.</footer>
  </div></main>;
}
