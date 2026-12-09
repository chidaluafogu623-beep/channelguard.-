import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceNav } from "@/components/workspace-nav";
import { DashboardExperience } from "@/components/dashboard-experience";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: businesses, error } = await supabase
    .from("businesses")
    .select("id,name,business_type,description,created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error("Could not load your business workspace.");
  if (!businesses?.length) redirect("/onboarding");

  const business = businesses[0];
  const firstName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim().split(/\s+/)[0]) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim().split(/\s+/)[0]) ||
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
