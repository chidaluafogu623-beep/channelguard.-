"use client";

import { useState } from "react";

type Message = { id: string; role: "user" | "assistant"; content: string };
type Props = { businessId: string; businessName: string; initialMessages: Message[] };

export function NexaChat({ businessId, businessName, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(text = draft) {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    setError("");
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content }]);
    setBusy(true);
    try {
      const response = await fetch("/api/nexa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, message: content }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "NEXA couldn't respond.");
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: data.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel" style={{padding:16}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",padding:"4px 4px 16px",borderBottom:"1px solid var(--line)"}}>
      <div><strong>NEXA</strong><div className="muted" style={{fontSize:12}}>Workspace: {businessName}</div></div>
      <span style={{fontSize:12,color:"var(--cyan)"}}>BUSINESS ASSISTANT</span>
    </div>
    <div aria-live="polite" style={{minHeight:300,maxHeight:520,overflowY:"auto",padding:"18px 4px",display:"flex",flexDirection:"column",gap:12}}>
      {!messages.length && <div style={{maxWidth:620,padding:"14px 16px",background:"#17263a",borderRadius:14}}>
        <strong>I'm NEXA.</strong>
        <p style={{lineHeight:1.6,marginBottom:8}}>I can help you understand your business, identify growth opportunities, improve your offer, and plan practical next steps.</p>
        <p className="muted" style={{fontSize:13,margin:0}}>Start by telling me what you want to improve in {businessName}.</p>
      </div>}
      {messages.map((message) => <div key={message.id} style={{alignSelf:message.role==="user"?"flex-end":"flex-start",maxWidth:"min(90%,700px)",padding:"12px 15px",borderRadius:14,background:message.role==="user"?"#17465a":"#17263a",lineHeight:1.65,whiteSpace:"pre-wrap"}}>{message.content}</div>)}
      {busy && <div className="muted" style={{fontSize:13}}>NEXA is thinking…</div>}
    </div>
    {error && <p role="alert" style={{color:"#ffb4a8",fontSize:13}}>{error}</p>}
    <div style={{display:"flex",gap:8,flexWrap:"wrap",padding:"4px 0 14px"}}>
      {["Review my business and find its biggest opportunity","Help me attract my first customers","Improve my product or service offer"].map((item)=><button key={item} type="button" className="btn" style={{fontSize:12,padding:"8px 10px"}} disabled={busy} onClick={()=>send(item)}>{item}</button>)}
    </div>
    <form onSubmit={(event)=>{event.preventDefault();void send();}} style={{display:"flex",gap:10,alignItems:"flex-end"}}>
      <textarea className="input" rows={2} maxLength={4000} value={draft} onChange={(event)=>setDraft(event.target.value)} placeholder="Ask NEXA about your business…" aria-label="Message NEXA" style={{resize:"vertical",minHeight:52}} />
      <button className="btn primary" disabled={busy||!draft.trim()} type="submit">{busy?"…":"Send"}</button>
    </form>
    <p className="muted" style={{fontSize:11,marginBottom:0}}>NEXA's suggestions are AI-generated. Verify important business decisions and figures.</p>
  </section>;
}
