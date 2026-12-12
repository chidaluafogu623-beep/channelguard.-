import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceNav } from "@/components/workspace-nav";
import { DashboardExperience } from "@/components/dashboard-experience";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: business, error } = await supabase.from("businesses")
    .select("id,name,business_type,description").eq("owner_id", user.id)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Could not load your business workspace.");
  if (!business) redirect("/onboarding");

  const [productsResult, storeResult, metricsResult, eventsResult] = await Promise.all([
    supabase.from("business_products").select("id,name,status,price,currency").eq("business_id", business.id).order("updated_at", { ascending: false }).limit(100),
    supabase.from("business_store_intelligence").select("store_url,platform,connection_status,public_data,data_coverage,last_scanned_at").eq("business_id", business.id).maybeSingle(),
    supabase.from("business_metrics").select("id,metric_date,metric_key,metric_value,currency,source").eq("business_id", business.id).order("metric_date", { ascending: false }).limit(100),
    supabase.from("selar_store_events").select("id,product_name,amount,currency,occurred_at,event_type").eq("business_id", business.id).order("occurred_at", { ascending: false }).limit(100)
  ]);
  const firstName = (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim().split(/\\s+/)[0]) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim().split(/\\s+/)[0]) || user.email?.split("@")[0] || "there";
  return <WorkspaceNav email={user.email || "Account"}><DashboardExperience
    firstName={firstName} businessName={business.name} businessType={business.business_type}
    businessDescription={business.description || ""} products={productsResult.data || []}
    store={storeResult.data || null} metrics={metricsResult.data || []} events={eventsResult.data || []}
  /></WorkspaceNav>;
}
