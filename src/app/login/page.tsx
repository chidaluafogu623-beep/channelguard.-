import { AuthForm } from "@/components/auth-form";
export default function LoginPage() { return <main className="container" style={{padding:"70px 0",maxWidth:480}}><a className="brand" href="/">CHANNEL<span style={{color:"var(--cyan)"}}>GUARD</span></a><h1 style={{marginTop:36}}>Welcome back</h1><p className="muted">Sign in to your business workspace.</p><AuthForm mode="login" /></main>; }
