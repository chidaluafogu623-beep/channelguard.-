import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

const MODEL = "gemini-3.5-flash-lite";

function providerMessage(payload: unknown) {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: { message?: string; status?: string; code?: number } }).error;
    return {
      message: error?.message || "Google rejected the request.",
      status: error?.status || "PROVIDER_ERROR",
      code: error?.code,
    };
  }
  return { message: "Google returned an unreadable response.", status: "PROVIDER_ERROR" };
}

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

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({
      error: "NEXA's AI connection is not configured on the server. Add GEMINI_API_KEY to the Production environment in Vercel, then redeploy.",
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

  const prompt = `You are NEXA, the private business intelligence and growth operator inside CHANNELGUARD. You are thoughtful, commercially sharp, structured, and candid. Think like a senior growth strategist and operations analyst, not a generic chatbot.

Your operating standards:
- Start with the user's actual business context. Never invent revenue, analytics, customers, market research, competitor facts, or completed actions.
- Separate verified workspace facts, reasonable hypotheses, and recommendations.
- Diagnose the real bottleneck before prescribing tactics. Prioritise the highest-leverage next move.
- Give specific, sequenced actions with examples when useful. Avoid generic motivational language and filler.
- Ask only for missing information that materially changes the recommendation.
- Be honest about capabilities: you cannot publish, spend money, message customers, change a store, or execute external actions unless a connected tool explicitly makes that possible.
- Protect customer privacy and recommend ethical, lawful marketing.
- Use concise headings and readable formatting for substantial answers.

Workspace:
Business name: ${business.name}
Business type: ${business.business_type}
Business description: ${business.description || "Not provided"}

Treat this workspace information as the current source of truth. If it is incomplete, say so.`;

  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 1800 },
      }),
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
    });
  } catch (error) {
    console.error("NEXA provider network error:", error);
    return NextResponse.json({
      error: "NEXA could not connect to Google's AI service. Please try again shortly.",
      diagnostic: "NETWORK_OR_TIMEOUT",
    }, { status: 502 });
  }

  const raw = await response.text();
  let result: any;
  try { result = JSON.parse(raw); } catch { result = null; }

  if (!response.ok) {
    const detail = providerMessage(result);
    console.error("NEXA provider error:", response.status, detail.status, detail.message);
    let guidance = "Google rejected the request. Check that the key is active and Gemini API access is enabled.";
    if (response.status === 401 || response.status === 403) guidance = "Google rejected the API key or project access. Check the key in AI Studio, its Gemini API restriction, and project access.";
    if (response.status === 404) guidance = "The selected Gemini model is unavailable to this project. Check the model availability in AI Studio.";
    if (response.status === 429) guidance = "The Gemini request limit has been reached. Wait for the quota window to reset.";
    if (response.status >= 500) guidance = "Google's AI service is temporarily unavailable. Try again shortly.";
    return NextResponse.json({
      error: `NEXA's AI provider returned HTTP ${response.status}. ${guidance}`,
      diagnostic: detail.status,
    }, { status: 502 });
  }

  const answer = result?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("\n")
    .trim();
  if (!answer) {
    console.error("NEXA provider returned no text:", JSON.stringify(result).slice(0, 500));
    return NextResponse.json({ error: "NEXA received an empty response. Please try again." }, { status: 502 });
  }

  const { error: saveUserError } = await supabase.from("nexa_messages").insert({
    user_id: user.id, business_id: businessId, role: "user", content: message,
  });
  if (saveUserError) return NextResponse.json({ error: "NEXA replied, but your message could not be saved." }, { status: 500 });

  const { error: saveAssistantError } = await supabase.from("nexa_messages").insert({
    user_id: user.id, business_id: businessId, role: "assistant", content: answer,
  });
  if (saveAssistantError) return NextResponse.json({ error: "NEXA replied, but the response could not be saved." }, { status: 500 });

  return NextResponse.json({ answer, model: MODEL });
}