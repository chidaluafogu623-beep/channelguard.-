import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {BusinessBrain} from "@/components/business-brain";

export default async function DashboardPage(){
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data:business,error:businessError}=await supabase.from("businesses").select("id,name,owner_id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(businessError)throw new Error("We couldn't load your business workspace.");
 if(!business)redirect("/onboarding");
 const [profileResult,productsResult,memoryResult,storeResult,selarResult,selarEventsResult]=await Promise.all([
  supabase.from("business_profiles").select("industry,business_model,target_audience,customer_pain_points,value_proposition,goals,marketing_channels,challenges").eq("business_id",business.id).maybeSingle(),
  supabase.from("business_products").select("id,name,description,product_type,price,currency,target_customer,status,url").eq("business_id",business.id).order("updated_at",{ascending:false}).limit(50),
  supabase.from("business_context_memory").select("id,memory_type,content,importance,is_active,created_at").eq("business_id",business.id).order("importance",{ascending:false}).order("created_at",{ascending:false}).limit(100),
  supabase.from("business_store_intelligence").select("store_url,platform,connection_status,public_data,data_coverage,last_scanned_at").eq("business_id",business.id).maybeSingle(),
  supabase.from("selar_connections").select("status,webhook_url,last_event_at").eq("business_id",business.id).maybeSingle(),
  supabase.from("selar_store_events").select("id,event_type,order_reference,product_name,amount,currency,occurred_at").eq("business_id",business.id).order("occurred_at",{ascending:false}).limit(10)
 ]);
 if(profileResult.error||productsResult.error||memoryResult.error||storeResult.error||selarResult.error||selarEventsResult.error)throw new Error("We couldn't load the Business Brain data.");
 const profile=profileResult.data??{industry:"",business_model:"",target_audience:"",customer_pain_points:"",value_proposition:"",goals:[],marketing_channels:[],challenges:""};
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page cg-business-brain-page"><div className="cg-overline">CHANNELGUARD · CENTRAL BUSINESS INTELLIGENCE</div><h1>Business Brain</h1><p className="cg-coming-description">Your command centre: one live business view powering every ChannelGuard feature.</p><BusinessBrain businessId={business.id} ownerId={user.id} businessName={business.name} initialProfile={profile} initialProducts={productsResult.data??[]} initialMemories={memoryResult.data??[]} initialStore={storeResult.data??null} initialSelar={selarResult.data??null} initialSelarEvents={selarEventsResult.data??[]}/></main></WorkspaceNav>;
}
