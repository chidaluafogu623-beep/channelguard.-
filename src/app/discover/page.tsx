import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {CustomerNetwork} from "@/components/customer-network";
export default async function DiscoverPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)redirect("/onboarding");
 const [products,listings,publicListings]=await Promise.all([
  supabase.from("business_products").select("id,name,description,product_type,price,currency,target_customer").eq("business_id",business.id).eq("status","active").order("updated_at",{ascending:false}),
  supabase.from("marketplace_listings").select("id,product_id,title,description,category,price,currency,status").eq("business_id",business.id).order("updated_at",{ascending:false}),
  supabase.from("marketplace_listings").select("id,business_name,title,description,category,price,currency,owner_id").eq("status","published").order("updated_at",{ascending:false}).limit(60)
 ]);
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">CUSTOMER MARKETPLACE</div><h1>Customer Network</h1><p className="cg-coming-description">Discover offers from businesses on ChannelGuard, or choose which of your own products you want to make publicly discoverable.</p><CustomerNetwork businessId={business.id} businessName={business.name} ownerId={user.id} products={products.data||[]} listings={listings.data||[]} publicListings={(publicListings.data||[]).filter(x=>x.owner_id!==user.id)}/></main></WorkspaceNav>;
}