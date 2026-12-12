import {NextRequest,NextResponse} from "next/server";
import {createHash,randomBytes} from "node:crypto";
import {createClient} from "@/lib/supabase/server";
export const runtime="nodejs";
const providers=["shopify","woocommerce","wix","squarespace","bigcommerce","magento","ecwid","custom","other"] as const;
export async function GET(){
 try{const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
 const {data:business}=await db.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
 const {data,error}=await db.from("store_connections").select("id,provider,store_url,connection_method,status,webhook_url,last_event_at,created_at").eq("business_id",business.id).order("created_at",{ascending:false});if(error)return NextResponse.json({error:"Could not load store connections."},{status:500});return NextResponse.json({ok:true,connections:data||[]});
 }catch{return NextResponse.json({error:"Could not load store connections."},{status:500});}
}
export async function POST(req:NextRequest){
 try{const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
 const body=await req.json().catch(()=>null);const provider=String(body?.provider||"").toLowerCase();if(!providers.includes(provider as typeof providers[number]))return NextResponse.json({error:"Choose a supported store platform."},{status:400});
 let storeUrl:string|null=null;if(body?.store_url){try{const u=new URL(String(body.store_url));if(u.protocol!=="https:"||u.username||u.password)throw new Error();storeUrl=u.origin;}catch{return NextResponse.json({error:"Enter a valid HTTPS store URL."},{status:400});}}
 const {data:business}=await db.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
 const secret=randomBytes(32).toString("base64url");const secretHash=createHash("sha256").update(secret).digest("hex");const webhookUrl=new URL("/api/integrations/stores/events",req.url).toString();
 const {data,error}=await db.from("store_connections").upsert({business_id:business.id,owner_id:user.id,provider,store_url:storeUrl,connection_method:"webhook",status:"connected",secret_hash:secretHash,webhook_url:webhookUrl,updated_at:new Date().toISOString()},{onConflict:"business_id,provider"}).select("id,provider,store_url,connection_method,status,webhook_url,last_event_at,created_at").single();
 if(error||!data)return NextResponse.json({error:"Could not create the store connection."},{status:500});return NextResponse.json({ok:true,connection:data,secret});
 }catch{return NextResponse.json({error:"Could not create the store connection."},{status:500});}
}
export async function DELETE(req:NextRequest){
 try{const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});const body=await req.json().catch(()=>null);const provider=String(body?.provider||"").toLowerCase();if(!providers.includes(provider as typeof providers[number]))return NextResponse.json({error:"Invalid provider."},{status:400});
 const {data:business}=await db.from("businesses").select("id").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
 const {error}=await db.from("store_connections").update({status:"disconnected",secret_hash:randomBytes(32).toString("hex"),updated_at:new Date().toISOString()}).eq("business_id",business.id).eq("owner_id",user.id).eq("provider",provider);if(error)return NextResponse.json({error:"Could not disconnect this store."},{status:500});return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Could not disconnect this store."},{status:500});}
}