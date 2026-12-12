import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {CustomerNetwork} from "@/components/customer-network";
import {CustomerEnquiryInbox} from "@/components/customer-enquiry-inbox";
export default async function DiscoverPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)redirect("/onboarding");
 const [products,listings,publicResult]=await Promise.all([
  supabase.from("business_products").select("id,name,description,product_type,price,currency,target_customer").eq("business_id",business.id).eq("status","active").order("updated_at",{ascending:false}),
  supabase.from("marketplace_listings").select("id,product_id,title,description,category,price,currency,status").eq("business_id",business.id).order("updated_at",{ascending:false}),
  supabase.from("customer_network_public_listings").select("id,business_name,title,description,category,price,currency").order("id",{ascending:false}).limit(60)
 ]);
 const listingIds=(listings.data||[]).map(x=>x.id);
 const publicListings=(publicResult.data||[]).filter(x=>!listingIds.includes(x.id));
 const {data:enquiries}=listingIds.length?await supabase.from("marketplace_enquiries").select("id,listing_id,buyer_id,message,status,created_at").in("listing_id",listingIds).order("created_at",{ascending:false}).limit(100):{data:[]};
 const listingTitles=new Map((listings.data||[]).map(x=>[x.id,x.title]));
 const inbox=(enquiries||[]).map(x=>({...x,listing_title:listingTitles.get(x.listing_id)||"Your offer"}));
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><div className="cg-overline">CUSTOMER MARKETPLACE</div><h1>Customer Network</h1><p className="cg-coming-description">Discover offers from businesses on ChannelGuard, or choose which of your own products you want to make publicly discoverable.</p><CustomerNetwork businessId={business.id} businessName={business.name} ownerId={user.id} products={products.data||[]} listings={listings.data||[]} publicListings={publicListings}/><CustomerEnquiryInbox initialItems={inbox}/></main></WorkspaceNav>;
}
