"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function NexaIcon() {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M24 3.5 28.7 18l15.8 6-15.8 6L24 44.5 19.3 30 3.5 24l15.8-6L24 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="m36.5 4 1.7 5.1 5.3 1.9-5.3 1.8-1.7 5.2-1.8-5.2-5.2-1.8 5.2-1.9L36.5 4Z" fill="currentColor"/>
    <circle cx="10" cy="39" r="2" fill="currentColor"/>
  </svg>;
}

export function NexaFloating() {
  const pathname = usePathname();
  if (pathname === "/nexa" || pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/auth")) return null;

  return <Link href="/nexa" className="nexa-floating" aria-label="Consult NEXA, your AI business assistant">
    <span className="nexa-floating-icon"><NexaIcon /></span>
    <span className="nexa-floating-copy"><strong>Consult NEXA</strong><small>Your AI growth operator</small></span>
    <span className="nexa-floating-arrow" aria-hidden="true">↗</span>
  </Link>;
}