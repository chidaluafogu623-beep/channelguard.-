import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {GrowthPilot} from "@/components/growthpilot";

export default async function GrowthPilotPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(!business)redirect("/onboarding");
 const {data:plans}=await supabase.from("business_growth_plans").select("id,title,objective,plan,status,created_at").eq("business_id",business.id).order("created_at",{ascending:false}).limit(20);
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">GROWTH & CUSTOMER ACQUISITION</div><h1>Growth Autopilot</h1><p className="cg-coming-description">Turn a business goal into a practical, measurable plan grounded in your Business Brain.</p><GrowthPilot businessId={business.id} businessName={business.name} initialPlans={plans||[]}/></main></WorkspaceNav>;
}
