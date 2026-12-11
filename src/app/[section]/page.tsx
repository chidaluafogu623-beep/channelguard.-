import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceNav } from "@/components/workspace-nav";

const sections: Record<string,{name:string;eyebrow:string;description:string;status:string;next:string[]}> = {
  growthpilot:{name:"GrowthPilot",eyebrow:"GROWTH & CUSTOMER ACQUISITION",description:"A focused workspace for planning campaigns, improving your offer and building repeatable customer acquisition.",status:"In development",next:["Campaign planning and content studio","Channel experiments and performance tracking","Guided publishing workflows"]},
  discover:{name:"Discover",eyebrow:"CUSTOMER MARKETPLACE",description:"A place for customers to discover products and services from businesses on ChannelGuard.",status:"In development",next:["Public business and product listings","Category discovery and search","Enquiries and listing insights"]},
  partnerlink:{name:"PartnerLink",eyebrow:"CREATOR & AFFILIATE NETWORK",description:"A workspace for connecting businesses with creators, publishers and partners who can help bring the right customers.",status:"In development",next:["Partner opportunity listings","Commission and campaign terms","Referral attribution and reporting"]},
  guardian:{name:"Guardian",eyebrow:"BUSINESS MONITORING",description:"A monitoring workspace designed to help you spot operational issues and respond before they become bigger problems.",status:"In development",next:["Connected website health checks","Product and operations alerts","Reviewable recommendations and activity history"]},
  pulse:{name:"Pulse",eyebrow:"BUSINESS INTELLIGENCE",description:"A clear view of business performance, customer activity and the signals behind your next decision.",status:"In development",next:["Connected sales and traffic metrics","Product and campaign performance","Growth scorecards and trends"]},
  automation:{name:"Automation Centre",eyebrow:"WORKFLOWS & AUTOMATION",description:"A place to build approved workflows around the tools and processes your business already uses.",status:"In development",next:["Scheduled reports and reminders","Follow-up and inventory workflows","Permission-based connected actions"]},
  settings:{name:"Settings",eyebrow:"WORKSPACE PREFERENCES",description:"Manage your workspace preferences and connected services.",status:"Coming soon",next:["Business profile and workspace details","Connected services and permissions","Account and subscription settings"]}
};
export default async function WorkspaceSection({params}:{params:Promise<{section:string}>}) {
  const {section}=await params;
  const item=sections[section];
  if(!item)notFound();
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/login");
  const [{data:business},{data:profile},{data:products},{data:memories}] = await Promise.all([\n    supabase.from("businesses").select("id,name").eq("owner_id",user.id).maybeSingle(),\n    supabase.from("business_profiles").select("industry,business_model,target_audience,value_proposition,goals").eq("owner_id",user.id).maybeSingle(),\n    supabase.from("business_products").select("id").eq("owner_id",user.id).eq("status","active"),\n    supabase.from("business_context_memory").select("id").eq("owner_id",user.id).eq("is_active",true)\n  ]);\n  return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page">
    <div className="cg-overline">{item.eyebrow}</div><h1>{item.name}</h1><p className="cg-coming-description">{item.description}</p>
    <section className="cg-coming-panel cg-shared-context-panel"><div className="cg-overline">CONNECTED BUSINESS CONTEXT</div><h2>{business?.name || "Your business"}</h2><p>Shared Business Brain is connected to this workspace. Every pillar reads the same owner-controlled profile, active offers and confirmed memories.</p><div className="cg-brain-stats"><span><b>{products?.length || 0}</b> active offers</span><span><b>{memories?.length || 0}</b> active memories</span><span><b>{profile?.industry ? "Ready" : "Needs details"}</b> profile</span></div><Link href="/business-brain" className="cg-primary-button">Open Business Brain ↗</Link></section><section className="cg-coming-panel"><span className="cg-coming-mark">✳</span><span className="cg-coming-status">{item.status}</span><h2>This part of ChannelGuard is being built.</h2><p>We’re shaping this as a real working product—not a collection of empty screens. This section will appear here as its features are ready.</p><div className="cg-coming-list">{item.next.map((line,i)=><div key={line}><span>0{i+1}</span>{line}</div>)}</div><Link href="/dashboard" className="cg-primary-button">Back to Command Centre ↗</Link></section>
  </main></WorkspaceNav>;
}
