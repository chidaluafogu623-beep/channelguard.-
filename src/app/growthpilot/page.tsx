import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {GrowthPilot} from "@/components/growthpilot";
export default async function GrowthPilotPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)redirect("/onboarding");
 const [profile,products,metrics,store,events]=await Promise.all([
  supabase.from("business_profiles").select("industry,business_model,target_audience,customer_pain_points,value_proposition,goals,marketing_channels,challenges").eq("business_id",business.id).maybeSingle(),
  supabase.from("business_products").select("id,name,description,product_type,price,currency,target_customer,status,url").eq("business_id",business.id).order("updated_at",{ascending:false}).limit(50),
  supabase.from("business_metrics").select("id,metric_date,metric_key,metric_value,currency,source,note").eq("business_id",business.id).order("metric_date",{ascending:false}).limit(100),
  supabase.from("business_store_intelligence").select("store_url,platform,connection_status,public_data,data_coverage,last_scanned_at").eq("business_id",business.id).maybeSingle(),
  supabase.from("selar_store_events").select("id,amount,currency,occurred_at,event_type,product_name").eq("business_id",business.id).order("occurred_at",{ascending:false}).limit(500)
 ]);
 if(profile.error||products.error||metrics.error||store.error||events.error)throw new Error("Growth Pilot could not load business data.");
 const connected=(events.data||[]).filter(e=>e.amount!==null&&e.currency).map(e=>({id:"selar-"+e.id,metric_date:new Date(e.occurred_at).toISOString().slice(0,10),metric_key:"revenue",metric_value:Number(e.amount),currency:e.currency,source:"selar",note:e.product_name||"Selar sale"}));
 const saleOrders=(events.data||[]).filter(e=>/sale|order|purchase/i.test(e.event_type)).map(e=>({id:"selar-order-"+e.id,metric_date:new Date(e.occurred_at).toISOString().slice(0,10),metric_key:"orders",metric_value:1,currency:"COUNT",source:"selar",note:e.product_name||"Selar order"}));
 const allMetrics=[...(metrics.data||[]),...connected,...saleOrders];
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">PROACTIVE BUSINESS GROWTH</div><h1>Growth Pilot</h1><p className="cg-coming-description">Performance charts, period comparisons, business diagnosis and prioritised next actions—based on your actual records.</p><GrowthPilot businessName={business.name} profile={profile.data} products={products.data||[]} metrics={allMetrics} storeData={store.data??null}/></main></WorkspaceNav>;
}
