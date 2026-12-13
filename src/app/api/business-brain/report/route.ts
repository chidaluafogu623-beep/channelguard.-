import {NextResponse} from "next/server";
import {createHash} from "node:crypto";
import {createClient} from "@/lib/supabase/server";

export const runtime="nodejs";

type Metric={metric_date:string;metric_key:string;metric_value:number|string;currency:string|null;source:string|null};
type BrainProfile={industry:string|null;business_model:string|null;target_audience:string|null;customer_pain_points:string|null;value_proposition:string|null;marketing_channels:string[]|null};
type BrainEvent={event_type:string;product_name:string|null;amount:number|null;currency:string|null;occurred_at:string};
type BrainStore={platform:string|null;public_data:{products?:unknown[]}|null;last_scanned_at:string|null};
type BrainMemory={memory_type:string;content:string;importance:number};
type BrainBusiness={name:string;business_type:string|null;description:string|null};
type Performance={status:string;comparison:null|{metric:string;current:number;previous:number;change_percent:number;currency:string|null;current_window:{from:string;to:string};previous_window:{from:string;to:string}};reason:string};
type Product={name:string;description:string|null;product_type:string;price:number|string|null;currency:string|null;target_customer:string|null;status:string};
const text=(v:unknown)=>typeof v==="string"?v.trim():"";
const compact=(v:string,n=240)=>v.replace(/\s+/g," ").slice(0,n);

function makeReport(input:{business:BrainBusiness;profile:BrainProfile|null;products:Product[];metrics:Metric[];events:BrainEvent[];store:BrainStore|null;memories:BrainMemory[]}){
 const {business,profile,products,metrics,events,store,memories}=input;
 const active=products.filter(p=>p.status==="active");
 const audienceText=[profile?.target_audience,...active.map(p=>p.target_customer)].filter(Boolean).join(" ");
 const offerText=[business.description,profile?.industry,profile?.business_model,...active.map(p=>p.name+" "+(p.description||""))].filter(Boolean).join(" ");
 const evidence:string[]=[];
 if(profile?.target_audience)evidence.push("Owner-entered target audience is available.");
 if(active.some(p=>p.target_customer))evidence.push("At least one active offer has an owner-entered target customer.");
 if(events.length)evidence.push("Connected store events are available, but customer-level segmentation is not inferred from event totals.");
 const segments:{name:string;fit_reason:string;needs:string;confidence:"low"|"medium";basis:string[]}[]=[];
 if(audienceText)segments.push({name:compact(profile?.target_audience||active.find(p=>p.target_customer)?.target_customer||"Declared target customer",100),fit_reason:"This segment is based on the audience information entered for the business or offer.",needs:compact(profile?.customer_pain_points||"Validate the segment's main problem through customer conversations and conversion data.",220),confidence:"medium",basis:["Owner-entered audience information"]});
 const lower=offerText.toLowerCase();
 const segmentHint=lower.includes("ebook")||lower.includes("book")||lower.includes("course")||lower.includes("masterclass")||lower.includes("digital")?"People actively seeking to learn or solve the specific problem covered by the digital offer":lower.includes("beauty")||lower.includes("skin")||lower.includes("makeup")?"Buyers seeking a practical beauty solution aligned with the offer":lower.includes("software")||lower.includes("saas")?"Businesses or professionals seeking to solve the operational problem described by the software":"People or organisations experiencing the specific problem the product or service is designed to solve";
 if(!segments.length&&offerText)segments.push({name:segmentHint,fit_reason:"A preliminary segment inferred from the business description and offer wording; it is not confirmed customer research.",needs:compact(profile?.customer_pain_points||"Research the segment's needs, objections and purchase triggers before scaling promotion.",220),confidence:"low",basis:["Business description and product/offer wording only"]});
 if(!segments.length)segments.push({name:"Audience not yet identifiable",fit_reason:"There is not enough offer or customer information to responsibly identify a segment.",needs:"Add a clear offer description and intended customer.",confidence:"low",basis:["Insufficient business information"]});
 const channels=Array.isArray(profile?.marketing_channels)?profile.marketing_channels.filter(Boolean):[];
 const primaryChannel=channels[0]||"Choose one channel where the intended customers already spend time; validate it with a small organic or low-cost test before committing ad spend.";
 const adPlan={recommended_channel:primaryChannel,channel_basis:channels.length?"Selected from the channels entered by the business owner; performance data is not yet sufficient to call it the best-performing channel.":"No active channel was provided, so this is a validation recommendation rather than a proven best channel.",audience:segments[0].name,message_angle:compact(profile?.value_proposition||active[0]?.description||business.description||"Lead with the specific problem your offer solves and the outcome it helps the buyer achieve.",220),offer:active[0]?active[0].name:"Clarify one specific offer before advertising",sample_copy:active[0]?"Trying to solve "+compact(profile?.customer_pain_points||"this problem",100)+"? "+active[0].name+" is designed to help. See what is included and decide whether it fits your needs.":"Describe the customer's problem, the result you offer and one clear next step.",test_metric:"Track qualified enquiries or purchases by channel, alongside spend where paid advertising is used.",guardrail:"Do not increase spend until tracking is working and a small test produces measurable qualified actions."};
 const now=new Date();const day=(d:Date)=>d.toISOString().slice(0,10);const start=new Date(now);start.setUTCDate(start.getUTCDate()-29);const priorStart=new Date(start);priorStart.setUTCDate(priorStart.getUTCDate()-30);const priorEnd=new Date(start);priorEnd.setUTCDate(priorEnd.getUTCDate()-1);
 const keys=[...new Set(metrics.map(m=>m.metric_key))];const candidates=keys.filter(k=>["revenue","orders","sales","leads","visitors"].includes(k.toLowerCase()));
 let performance:Performance={status:"INSUFFICIENT DATA",comparison:null,reason:"No supported metric has records in both comparable 30-day windows."};
 for(const key of candidates){const rows=metrics.filter(m=>m.metric_key===key);const current=rows.filter(m=>m.metric_date>=day(start)&&m.metric_date<=day(now));const previous=rows.filter(m=>m.metric_date>=day(priorStart)&&m.metric_date<=day(priorEnd));const currencies=[...new Set(rows.map(m=>m.currency||"").filter(Boolean))];if(currencies.length>1)continue;if(current.length&&previous.length){const a=current.reduce((s,m)=>s+Number(m.metric_value),0),b=previous.reduce((s,m)=>s+Number(m.metric_value),0);if(b<=0)continue;const change=(a-b)/b*100;performance={status:change>5?"GROWING":change< -5?"DECLINING":"STAGNANT",comparison:{metric:key,current:a,previous:b,change_percent:Number(change.toFixed(1)),currency:currencies[0]||null,current_window:{from:day(start),to:day(now)},previous_window:{from:day(priorStart),to:day(priorEnd)}},reason:"Based on comparable dated records from the two 30-day windows."};break;}}
 const gaps:string[]=[];if(!active.length)gaps.push("No active products or offers are recorded.");if(!profile?.target_audience)gaps.push("Target audience is not owner-confirmed.");if(!metrics.length)gaps.push("No dated performance metrics are recorded.");if(!events.length)gaps.push("No connected store events have been received.");if(!store?.public_data?.products?.length)gaps.push("No public product catalogue was extracted from the connected store.");if(!profile?.marketing_channels?.length)gaps.push("Marketing channels are not recorded.");
 const actions=[{priority:1,title:"Improve data coverage",action:gaps[0]||"Connect product, customer and campaign-level records so recommendations can become more specific.",reason:"Better evidence improves every downstream decision."},{priority:2,title:"Validate the primary audience",action:"Interview recent buyers or run a small message test with the proposed segment; record objections and buying triggers.",reason:"The current segment is a hypothesis unless supported by owner-entered or customer evidence."},{priority:3,title:"Run one measurable channel test",action:"Use the sample message and track qualified enquiries or purchases by channel before scaling.",reason:"Channel choice should be validated by conversion evidence, not assumptions."}];
 return {schema_version:1,generated_at:now.toISOString(),business:{name:business.name,industry:text(profile?.industry)||business.business_type||"Not provided",business_model:text(profile?.business_model)||"Not provided"},health:performance,audience:{segments,evidence,limitations:"No demographic, customer-level or market research is assumed unless it exists in connected records."},advertising:adPlan,diagnosis:{known_offers:active.length,recorded_store_events:events.length,recorded_metrics:metrics.length,active_memories:memories.length,data_gaps:gaps},prioritized_actions:actions,source_summary:{profile_available:!!profile,active_products:active.length,store_scan_available:!!store?.last_scanned_at,store_platform:store?.platform||null,selar_events:events.length,metrics:metrics.length}};
}

export async function GET(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const businessId=new URL(request.url).searchParams.get("businessId")||"";
 if(!/^[0-9a-f-]{36}$/i.test(businessId))return NextResponse.json({error:"Invalid business workspace."},{status:400});
 const {data:business}=await supabase.from("businesses").select("id").eq("id",businessId).eq("owner_id",user.id).maybeSingle();if(!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
 const {data,error}=await supabase.from("business_brain_reports").select("id,generated_at,report").eq("business_id",businessId).eq("owner_id",user.id).eq("report_type","business_diagnosis").order("generated_at",{ascending:false}).limit(1).maybeSingle();
 if(error)return NextResponse.json({error:"Saved Business Brain report could not be loaded."},{status:503});
 return NextResponse.json({report:data?.report??null,reportId:data?.id??null,generatedAt:data?.generated_at??null});
}

export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in to generate a Business Brain report."},{status:401});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}
 const businessId=text(body&&typeof body==="object"&&"businessId" in body?(body as {businessId:unknown}).businessId:"");if(!/^[0-9a-f-]{36}$/i.test(businessId))return NextResponse.json({error:"Choose a valid business workspace."},{status:400});
 const {data:business,error:businessError}=await supabase.from("businesses").select("id,name,business_type,description").eq("id",businessId).eq("owner_id",user.id).single();
 if(businessError||!business)return NextResponse.json({error:"Business workspace not found."},{status:404});
 const [profile,products,metrics,events,store,memories]=await Promise.all([
  supabase.from("business_profiles").select("industry,business_model,target_audience,customer_pain_points,value_proposition,goals,marketing_channels,challenges").eq("business_id",businessId).maybeSingle(),
  supabase.from("business_products").select("name,description,product_type,price,currency,target_customer,status").eq("business_id",businessId).order("updated_at",{ascending:false}).limit(100),
  supabase.from("business_metrics").select("metric_date,metric_key,metric_value,currency,source").eq("business_id",businessId).order("metric_date",{ascending:false}).limit(500),
  supabase.from("selar_store_events").select("event_type,product_name,amount,currency,occurred_at").eq("business_id",businessId).order("occurred_at",{ascending:false}).limit(500),
  supabase.from("business_store_intelligence").select("platform,public_data,last_scanned_at,data_coverage").eq("business_id",businessId).maybeSingle(),
  supabase.from("business_context_memory").select("memory_type,content,importance").eq("business_id",businessId).eq("is_active",true).order("importance",{ascending:false}).limit(100)
 ]);
 const errors=[profile.error,products.error,metrics.error,events.error,store.error,memories.error].filter(Boolean);if(errors.length){console.error("Business Brain report data load failed",errors.map(e=>e?.message));return NextResponse.json({error:"Business data could not be loaded. No report was generated."},{status:503});}
 const report=makeReport({business,profile:profile.data,products:products.data||[],metrics:metrics.data||[],events:events.data||[],store:store.data,memories:memories.data||[]});
 const fingerprint=createHash("sha256").update(JSON.stringify(report)).digest("hex");
 const saved=await supabase.from("business_brain_reports").insert({business_id:businessId,owner_id:user.id,report_type:"business_diagnosis",report_version:1,data_fingerprint:fingerprint,report}).select("id,generated_at,report").single();
 if(saved.error||!saved.data){console.error("Business Brain report save failed",saved.error?.message);return NextResponse.json({error:"The report was generated but could not be saved. Please retry."},{status:500});}
 return NextResponse.json({reportId:saved.data.id,generatedAt:saved.data.generated_at,report:saved.data.report});
}
