import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/onboarding-form";
export default async function OnboardingPage() { const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login"); return <main className="container" style={{maxWidth:680,padding:"64px 0"}}><a className="brand" href="/">CHANNEL<span style={{color:"var(--cyan)"}}>GUARD</span></a><h1 style={{marginTop:36}}>Set up your business</h1><p className="muted">Tell NEXA what kind of business you operate. You can update these details later.</p><OnboardingForm /></main>; }
