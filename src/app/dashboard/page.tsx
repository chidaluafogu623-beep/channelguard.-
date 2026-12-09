import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceNav } from "@/components/workspace-nav";
import { DashboardExperience } from "@/components/dashboard-experience";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  console.info("[CHANNELGUARD DASHBOARD] session found", Boolean(user));
  if (authError || !user) redirect("/login");
  console.info("[CHANNELGUARD DASHBOARD] user id", user.id);

  const { data: business, error } = await supabase
    .from("businesses")
    .select("id,name,business_type,description")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[CHANNELGUARD DASHBOARD] workspace lookup failed", error);
    throw new Error("Could not load your business workspace.");
  }
  console.info("[CHANNELGUARD DASHBOARD] workspace found", Boolean(business));
  if (!business) {
    console.info("[CHANNELGUARD DASHBOARD] redirect target", "/onboarding");
    redirect("/onboarding");
  }

  const firstName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim().split(/\\s+/)[0]) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim().split(/\\s+/)[0]) ||
    user.email?.split("@")[0] ||
    "there";

  return (
    <WorkspaceNav email={user.email || "Account"}>
      <DashboardExperience
        firstName={firstName}
        businessName={business.name}
        businessType={business.business_type}
        businessDescription={business.description || ""}
      />
    </WorkspaceNav>
  );
}
