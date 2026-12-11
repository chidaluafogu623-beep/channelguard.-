import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {SettingsForm} from "@/components/settings-form";

export default async function SettingsPage() {
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)redirect("/login");
  const {data:business,error}=await supabase.from("businesses")
    .select("id,name,business_type,description")
    .eq("owner_id",user.id)
    .order("created_at",{ascending:false})
    .limit(1)
    .maybeSingle();
  if(error)throw new Error("We couldn't load your workspace settings.");
  if(!business)redirect("/onboarding");
  return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page">
    <div className="cg-overline">WORKSPACE PREFERENCES</div><h1>Settings</h1>
    <p className="cg-coming-description">Manage your account information and business profile.</p>
    <SettingsForm business={business} email={user.email||""}/>
  </main></WorkspaceNav>;
}
