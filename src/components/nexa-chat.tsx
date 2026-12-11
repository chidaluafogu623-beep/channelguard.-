"use client";

import { useEffect, useRef, useState } from "react";

type Message = { id: string; role: "user" | "assistant"; content: string };
type Props = { businessId: string; businessName: string; initialMessages: Message[] };

function NexaMark({ small = false }: { small?: boolean }) {
  return <span className={small ? "nexa-mark nexa-mark-small" : "nexa-mark"} aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none">
      <path d="M10 36V12L38 36V12" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="38" cy="12" r="4" fill="#D2F1E2"/><circle cx="10" cy="36" r="3" fill="#D2F1E2"/>
      <path d="M17 29.8 24 23.8 31 17.8" stroke="#0b1513" strokeWidth="2.1" strokeLinecap="round"/>
    </svg>
  </span>;
}

function SendIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="m10.1 13.9 4.8-4.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>;
}

const starters = [
  { icon: "↗", title: "Find my growth opportunities", prompt: "Analyse my business and identify the three highest-impact growth opportunities. Explain why each matters and what I should do first." },
  { icon: "◎", title: "Understand my customers", prompt: "Help me define my best-fit customers, what they need, what stops them buying, and how to reach them." },
  { icon: "✳", title: "Strengthen my offer", prompt: "Review my product or service positioning. Help me make the offer clearer, more compelling, and easier to buy." },
];

export function NexaChat({ businessId, businessName, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prompt = new URLSearchParams(window.location.search).get("prompt");
    if (prompt) setDraft(prompt);
  }, []);

  async function send(text = draft) {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    setError("");
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content }]);
    setBusy(true);
    window.setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }), 40);
    try {
      const response = await fetch("/api/nexa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, message: content }),
      });
      const data = await response.json();
      if (typeof data.usage?.used === "number" && typeof data.usage?.limit === "number") setUsage({ used: data.usage.used, limit: data.usage.limit });
      if (!response.ok) throw new Error(data.error || "NEXA couldn't respond.");
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: data.answer }]);
      window.setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="nexa-workspace">
    <div className="nexa-chat-top">
      <div className="nexa-identity">
        <NexaMark small />
        <div><strong>NEXA</strong><span>BUSINESS INTELLIGENCE</span></div>
      </div>
      <div className="nexa-context"><i /> CONNECTED TO <b>{businessName}</b></div>
    </div>

    <div className="nexa-conversation" ref={scrollRef} aria-live="polite">
      {!messages.length && <div className="nexa-welcome">
        <div className="nexa-welcome-mark"><NexaMark /></div>
        <div className="nexa-eyebrow">YOUR BUSINESS. UNDERSTOOD.</div>
        <h2>Let&apos;s make your next move<br/><span>your smartest one.</span></h2>
        <p>NEXA brings strategy, customer insight and practical growth thinking into one focused workspace. Start with a challenge or explore a direction below.</p>
        <div className="nexa-starter-grid">
          {starters.map((item) => <button key={item.title} className="nexa-starter" type="button" disabled={busy} onClick={() => void send(item.prompt)}>
            <span className="nexa-starter-icon">{item.icon}</span><strong>{item.title}</strong><span className="nexa-starter-arrow">↗</span>
          </button>)}
        </div>
      </div>}
      {messages.map((message) => <article key={message.id} className={message.role === "user" ? "nexa-message nexa-message-user" : "nexa-message nexa-message-ai"}>
        {message.role === "assistant" && <div className="nexa-message-avatar"><NexaMark small /></div>}
        <div className="nexa-message-body">
          <div className="nexa-message-label">{message.role === "assistant" ? "NEXA" : "YOU"}</div>
          <div className="nexa-message-content">{message.content}</div>
        </div>
      </article>)}
      {busy && <div className="nexa-thinking"><NexaMark small/><span>NEXA is thinking through your request</span><i/><i/><i/></div>}
    </div>

    <div className="nexa-composer-wrap">
      {error && <div className="nexa-error" role="alert"><strong>Connection issue</strong><span>{error}</span></div>}
      <form className="nexa-composer" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <textarea rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Ask NEXA anything about your business…" aria-label="Message NEXA" />
        <button className="nexa-send" disabled={busy || !draft.trim()} type="submit" aria-label="Send message"><SendIcon /></button>
      </form>
      <div className="nexa-composer-foot"><span>{usage ? `DAILY ALLOWANCE · ${usage.used} / ${usage.limit} USED` : "DAILY USAGE IS LIMITED"} · ↵ Send · Shift + ↵ New line</span><span>AI-GENERATED INSIGHTS · VERIFY IMPORTANT DECISIONS</span></div>
    </div>
  </section>;
}