import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to use NEXA." }, { status: 401 });

  const body = await request.json().catch(() => null) as { businessId?: string; message?: string } | null;
  const businessId = body?.businessId;
  const message = body?.message?.trim();
  if (!businessId || !message || message.length > 4000) {
    return NextResponse.json({ error: "Enter a message of up to 4,000 characters." }, { status: 400 });
  }

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id,name,business_type,description")
    .eq("id", businessId)
    .eq("owner_id", user.id)
    .single();
  if (businessError || !business) return NextResponse.json({ error: "That workspace could not be found." }, { status: 404 });

  const { data: history } = await supabase
    .from("nexa_messages")
    .select("role,content")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(12);

  const { error: saveUserError } = await supabase.from("nexa_messages").insert({
    user_id: user.id, business_id: businessId, role: "user", content: message,
  });
  if (saveUserError) return NextResponse.json({ error: "Could not save your message. Run the NEXA database setup first." }, { status: 500 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "NEXA's chat interface and workspace memory are ready, but its AI connection hasn't been configured yet. Add GEMINI_API_KEY to Vercel to activate responses.",
    }, { status: 503 });
  }

  const prior: ChatMessage[] = (history ?? []).reverse().map((item) => ({
    role: item.role as ChatMessage["role"], content: item.content,
  }));
  const contents = [...prior, { role: "user" as const, content: message }]
    .slice(-12)
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    }));

  const prompt = `You are NEXA, the business-aware AI assistant inside CHANNELGUARD. Be practical, clear, honest, and specific. Do not invent sales, analytics, customers, competitor facts, or completed actions. If information is missing, ask for it. Give actionable steps suitable for the business described. You cannot execute external actions unless a connected tool explicitly provides that ability.

Workspace:
Business name: ${business.name}
Business type: ${business.business_type}
Business description: ${business.description || "Not provided"}

Use this workspace context when relevant. Distinguish suggestions from verified business data.`;

  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt }] },
      contents,
      generationConfig: { temperature: 0.65, maxOutputTokens: 1200 },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("NEXA provider error:", response.status, details.slice(0, 500));
    return NextResponse.json({ error: "NEXA couldn't reach its AI provider. Check the server's Gemini API configuration and try again." }, { status: 502 });
  }

  const result = await response.json();
  const answer = result?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("\n")
    .trim();
  if (!answer) return NextResponse.json({ error: "NEXA returned an empty response. Please try again." }, { status: 502 });

  const { error: saveAssistantError } = await supabase.from("nexa_messages").insert({
    user_id: user.id, business_id: businessId, role: "assistant", content: answer,
  });
  if (saveAssistantError) return NextResponse.json({ error: "NEXA replied, but the response could not be saved." }, { status: 500 });

  return NextResponse.json({ answer });
}
