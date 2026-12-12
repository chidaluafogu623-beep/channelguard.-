import {NextRequest,NextResponse} from "next/server";
import {createHash,randomBytes} from "node:crypto";
import {createClient} from "@/lib/supabase/server";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Sign in before connecting Selar."},{status:401});
  const {data:business,error:businessError}=await supabase.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(businessError||!business)return NextResponse.json({error:"Your business workspace could not be found."},{status:404});
  const secret=randomBytes(32).toString("base64url");
  const webhookUrl=new URL("/api/integrations/selar/events",req.url).toString();
  const secretHash=createHash("sha256").update(secret).digest("hex");
  const {data,error}=await supabase.from("selar_connections").upsert({business_id:business.id,owner_id:user.id,provider:"selar",status:"connected",secret_hash:secretHash,webhook_url:webhookUrl,connected_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:"business_id"}).select("id,status,webhook_url,connected_at").single();
  if(error||!data)return NextResponse.json({error:"ChannelGuard could not create the Selar connection. Please retry."},{status:500});
  return NextResponse.json({ok:true,connection:data,secret});
 }catch{return NextResponse.json({error:"Unable to create the Selar connection."},{status:500});}
}
export async function DELETE(){
 try{
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
  const {data:business}=await supabase.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
  const {error}=await supabase.from("selar_connections").update({status:"disconnected",secret_hash:null,updated_at:new Date().toISOString()}).eq("business_id",business.id).eq("owner_id",user.id);
  if(error)return NextResponse.json({error:"Could not disconnect Selar."},{status:500});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Unable to disconnect Selar."},{status:500});}
}
