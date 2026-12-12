import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {PulseAnalytics} from "@/components/pulse-analytics";
export default async function PulsePage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)redirect("/onboarding");
 const {data:metrics}=await supabase.from("business_metrics").select("id,metric_date,metric_key,metric_value,currency,source,note").eq("business_id",business.id).order("metric_date",{ascending:false}).limit(100);
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">BUSINESS INTELLIGENCE</div><h1>Pulse Analytics</h1><p className="cg-coming-description">A clear, honest record of your business performance. Add verified figures to establish your baseline before making growth decisions.</p><PulseAnalytics businessId={business.id} initialMetrics={metrics||[]}/></main></WorkspaceNav>;
}