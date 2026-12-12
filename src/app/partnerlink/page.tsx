import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {PartnerExchange} from "@/components/partner-exchange";
import {PartnerApplicationInbox} from "@/components/partner-application-inbox";
export default async function PartnerLinkPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)redirect("/onboarding");
 const [own,openResult,submitted]=await Promise.all([
  supabase.from("partner_opportunities").select("id,title,description,partner_type,commission_model,commission_value,currency,status,created_at").eq("business_id",business.id).order("created_at",{ascending:false}),
  supabase.from("partnerlink_public_opportunities").select("id,title,description,partner_type,commission_model,commission_value,currency,created_at").order("created_at",{ascending:false}).limit(60),
  supabase.from("partner_applications").select("id,opportunity_id,applicant_id,message,status,created_at").eq("applicant_id",user.id).order("created_at",{ascending:false}).limit(100)
 ]);
 const opportunityIds=(own.data||[]).map(x=>x.id);
 const open=(openResult.data||[]).filter(x=>!opportunityIds.includes(x.id));
 const {data:applications}=opportunityIds.length?await supabase.from("partner_applications").select("id,opportunity_id,applicant_id,message,status,created_at").in("opportunity_id",opportunityIds).order("created_at",{ascending:false}).limit(100):{data:[]};
 const titles=new Map([...(own.data||[]),...open].map(x=>[x.id,x.title]));
 const inbox=(applications||[]).map(x=>({...x,opportunity_title:titles.get(x.opportunity_id)||"Your opportunity"}));
 const myApplications=(submitted.data||[]).map(x=>({...x,opportunity_title:titles.get(x.opportunity_id)||"Partner opportunity"}));
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">CREATOR & AFFILIATE NETWORK</div><h1>PartnerLink</h1><p className="cg-coming-description">Find suitable creators, affiliates and publishers—or publish a transparent opportunity for partners to apply to.</p><PartnerExchange businessId={business.id} ownerId={user.id} own={own.data||[]} opportunities={open}/><PartnerApplicationInbox initialItems={inbox} ownApplications={myApplications}/></main></WorkspaceNav>;
}
