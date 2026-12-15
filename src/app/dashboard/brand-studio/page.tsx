import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {WorkspaceNav} from "@/components/workspace-nav";
import {BrandStudio} from "./brand-studio";

export default async function BrandStudioPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 const {data:business,error}=await supabase.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(error)throw new Error("We couldn't verify your business workspace.");
 if(!business)redirect("/onboarding");
 return <WorkspaceNav email={user.email||"Account"}><main className="cg-dashboard cg-coming-page"><BrandStudio/></main></WorkspaceNav>;
}
