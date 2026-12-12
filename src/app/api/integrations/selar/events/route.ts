import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const runtime="nodejs";
export const maxDuration=10;
export async function POST(req:NextRequest){
 try{
  const secret=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"").trim()||req.headers.get("x-channelguard-secret")||"";
  if(secret.length<32)return NextResponse.json({error:"Unauthorized"},{status:401});
  const raw=await req.text();
  if(raw.length>65536)return NextResponse.json({error:"Payload too large"},{status:413});
  let payload:unknown;
  try{payload=JSON.parse(raw);}catch{return NextResponse.json({error:"Expected a JSON payload."},{status:400});}
  if(!payload||typeof payload!=="object"||Array.isArray(payload))return NextResponse.json({error:"Expected a JSON object."},{status:400});
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("channelguard_receive_selar_event",{p_secret:secret,p_payload:payload});
  if(error)return NextResponse.json({error:"The webhook could not be authenticated or processed."},{status:401});
  return NextResponse.json(data||{ok:true});
 }catch{return NextResponse.json({error:"Webhook processing failed."},{status:500});}
}
