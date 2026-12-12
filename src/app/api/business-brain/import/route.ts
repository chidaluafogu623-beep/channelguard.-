import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const runtime = "nodejs";

function isPublicIp(ip: string) {
  if (ip.includes(":")) {
    const value = ip.toLowerCase();
    return !(value === "::1" || value === "::" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80:") || value.startsWith("::ffff:"));
  }
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some(n => n < 0 || n > 255)) return false;
  const [a,b] = parts;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
}

async function assertPublicHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("Private network addresses cannot be imported.");
  if (isIP(host)) {
    if (!isPublicIp(host)) throw new Error("Private network addresses cannot be imported.");
    return;
  }
  const records = await lookup(host, { all: true, verbatim: true });
  if (!records.length || records.some(record => !isPublicIp(record.address))) throw new Error("This website does not resolve to a public address.");
}

function cleanHtml(html: string) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<(nav|footer|header|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--([\s\S]*?)-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();
}

function meta(html: string, key: string) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp('<meta[^>]+(?:name|property)=["\\']' + escaped + '["\\'][^>]+content=["\\']([^"\\']*)["\\']', "i"),
    new RegExp('<meta[^>]+content=["\\']([^"\\']*)["\\'][^>]+(?:name|property)=["\\']' + escaped + '["\\']', "i")
  ];
  for (const pattern of patterns) { const match = html.match(pattern); if (match?.[1]) return cleanHtml(match[1]); }
  return "";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  let body: { businessId?: unknown; url?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const businessId = typeof body.businessId === "string" ? body.businessId : "";
  const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
  if (!businessId || rawUrl.length > 2048) return NextResponse.json({ error: "Enter a valid website URL." }, { status: 400 });
  const { data: business } = await supabase.from("businesses").select("id,name").eq("id", businessId).eq("owner_id", user.id).maybeSingle();
  if (!business) return NextResponse.json({ error: "Business workspace not found." }, { status: 404 });

  let current: URL;
  try { current = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl); }
  catch { return NextResponse.json({ error: "Enter a valid website address." }, { status: 400 }); }
  if (!["http:", "https:"].includes(current.protocol) || current.username || current.password) return NextResponse.json({ error: "Only public HTTP or HTTPS websites can be imported." }, { status: 400 });

  try {
    let response: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      await assertPublicHost(current.hostname);
      response = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "User-Agent": "ChannelGuardBusinessImporter/1.0", "Accept": "text/html,application/xhtml+xml" } });
      if ([301,302,303,307,308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location || hop === 3) throw new Error("The website redirected too many times.");
        current = new URL(location, current);
        if (!["http:", "https:"].includes(current.protocol)) throw new Error("Unsupported redirect destination.");
        continue;
      }
      break;
    }
    if (!response?.ok) throw new Error("The website could not be read. Check that it is public and try again.");
    const type = response.headers.get("content-type") || "";
    if (!type.includes("text/html") && !type.includes("application/xhtml+xml")) throw new Error("This importer currently supports public web pages, not file downloads.");
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > 1_500_000) throw new Error("This page is too large to import.");
    const html = (await response.text()).slice(0, 1_500_000);
    const title = cleanHtml(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "") || business.name;
    const description = meta(html, "description") || meta(html, "og:description");
    const headings = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(match => cleanHtml(match[1])).filter(Boolean).slice(0, 30);
    const text = cleanHtml(html).slice(0, 12000);
    if (text.length < 120) throw new Error("There wasn't enough readable text on this page to import.");
    const sections = [
      "Website: " + current.toString() + "\nPage title: " + title + "\nPage description: " + description + "\nKey headings: " + headings.join(" | "),
      ...text.match(/.{1,1100}/g) || []
    ];
    const rows = sections.map((content, index) => ({ business_id: businessId, owner_id: user.id, memory_type: "fact", content: ("Website import · " + current.hostname + " · " + content).slice(0, 1200), source: "user_entered", importance: index === 0 ? 4 : 2 }));
    const { error } = await supabase.from("business_context_memory").insert(rows);
    if (error) {
      console.error("[BUSINESS BRAIN IMPORT] save failed", error.message);
      return NextResponse.json({ error: "The page was read, but ChannelGuard couldn't save its information." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, title, url: current.toString(), importedSections: rows.length, note: "Imported page information is now part of this ChannelGuard business workspace. Review it in Business Brain." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The website could not be imported.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
