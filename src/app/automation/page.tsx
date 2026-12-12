import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {AutomationCentre} from "@/components/automation-centre";
export default async function AutomationPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(!business)redirect("/onboarding");
 const [workflows,notifications]=await Promise.all([
  supabase.from("automation_workflows").select("id,workflow_type,cadence,title,details,next_run_at,is_active,last_run_at").eq("business_id",business.id).order("created_at",{ascending:false}).limit(100),
  supabase.from("automation_notifications").select("id,title,message,scheduled_for,read_at,created_at").eq("business_id",business.id).order("created_at",{ascending:false}).limit(100)
 ]);
 if(workflows.error||notifications.error)throw new Error("Automation Centre could not load your workflows.");
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">WORKFLOWS & AUTOMATION</div><h1>Automation Centre</h1><p className="cg-coming-description">Create reminders and recurring business reviews. Scheduled runs produce private in-app notifications, with no customer-facing actions without your approval.</p><AutomationCentre businessId={business.id} ownerId={user.id} initialWorkflows={workflows.data||[]} initialNotifications={notifications.data||[]}/></main></WorkspaceNav>;
}
