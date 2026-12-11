"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function NexaIcon() {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M10 36V12L38 36V12" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="38" cy="12" r="4" fill="#D2F1E2"/><circle cx="10" cy="36" r="3" fill="#D2F1E2"/>
    <path d="M17 29.8 24 23.8 31 17.8" stroke="#0b1513" strokeWidth="2.1" strokeLinecap="round"/>
  </svg>;
}

export function NexaFloating() {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/onboarding" || pathname === "/nexa" || pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/auth")) return null;

  return <Link href="/nexa" className="nexa-floating" aria-label="Consult NEXA, your AI business assistant">
    <span className="nexa-floating-icon"><NexaIcon /></span>
    <span className="nexa-floating-copy"><strong>Chat with NEXA</strong><small>Your AI business partner</small></span>
    <span className="nexa-floating-arrow" aria-hidden="true">↗</span>
  </Link>;
}