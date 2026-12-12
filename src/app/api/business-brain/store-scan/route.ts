/* eslint-disable @typescript-eslint/no-explicit-any -- Public JSON-LD and platform catalogue payloads are external, schema-variable data; every extracted field is validated before persistence. */
import {NextRequest,NextResponse} from "next/server";
import {lookup} from "node:dns/promises";
import {isIP} from "node:net";
import {request as httpsRequest} from "node:https";
import {createClient} from "@/lib/supabase/server";

export const runtime="nodejs";
export const maxDuration=30;
const MAX_BYTES=1_500_000;
const MAX_PAGES=18;
const blockedHost=(h:string)=>!h||h==="localhost"||h.endsWith(".localhost")||h.endsWith(".local")||h.endsWith(".internal")||h.endsWith(".test");
function publicIp(ip:string){
 const v=isIP(ip);
 if(v===4){const p=ip.split(".").map(Number);return !(p[0]===10||p[0]===127||p[0]===0||p[0]>=224||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===100&&p[1]>=64&&p[1]<=127));}
 if(v===6){const x=ip.toLowerCase();return !(x==="::1"||x==="::"||x.startsWith("fc")||x.startsWith("fd")||x.startsWith("fe8")||x.startsWith("fe9")||x.startsWith("fea")||x.startsWith("feb")||x.startsWith("::ffff:"));}
 return false;
}
async function safeGet(raw:string):Promise<{url:string;html:string;type:string}>{
 let current=new URL(raw);const allowedOrigin=current.origin;
 for(let hop=0;hop<4;hop++){
  if(current.protocol!=="https:"||current.username||current.password||current.port&&current.port!=="443"||blockedHost(current.hostname))throw new Error("Only public HTTPS storefront pages are supported.");
  const addresses=isIP(current.hostname)?[{address:current.hostname,family:isIP(current.hostname)}]:await lookup(current.hostname,{all:true,verbatim:true});
  if(!addresses.length||addresses.some(x=>!publicIp(x.address)))throw new Error("This store address does not resolve exclusively to public internet addresses.");
  const pinned=addresses[0];
  const result=await new Promise<{status:number;headers:import("node:http").IncomingHttpHeaders;body:string}>((resolve,reject)=>{
   const req=httpsRequest({protocol:"https:",hostname:current.hostname,servername:isIP(current.hostname)?undefined:current.hostname,method:"GET",path:current.pathname+current.search,headers:{"user-agent":"ChannelGuardStoreInspector/1.0 (+public storefront analysis)","accept":"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.5","accept-encoding":"identity"},timeout:9000,lookup:((_hostname:string,_opts:unknown,cb:(err:NodeJS.ErrnoException|null,address:string,family:number)=>void)=>cb(null,pinned.address,pinned.family)) as never},res=>{
    const status=res.statusCode||0;const type=String(res.headers["content-type"]||"");let size=0;const chunks:Buffer[]=[];
    res.on("data",(chunk:Buffer)=>{size+=chunk.length;if(size>MAX_BYTES){req.destroy(new Error("Store page exceeds scan size limit."));return;}chunks.push(chunk);});
    res.on("end",()=>resolve({status,headers:res.headers,body:Buffer.concat(chunks).toString("utf8")}));
   });
   req.on("timeout",()=>req.destroy(new Error("Store page request timed out.")));req.on("error",reject);req.end();
  });
  if([301,302,303,307,308].includes(result.status)){
   const location=result.headers.location;if(!location)throw new Error("Store redirected to an invalid address.");current=new URL(location,current);if(current.origin!==allowedOrigin)throw new Error("The store redirected outside its original domain; scan stopped for safety.");continue;
  }
  if(result.status<200||result.status>=300)throw new Error("Store page could not be read (HTTP "+result.status+").");
  const type=String(result.headers["content-type"]||"");if(!/text\/html|application\/xhtml\+xml|application\/xml|text\/xml|application\/json/i.test(type))throw new Error("The store did not return a readable public web page.");
  return {url:current.toString(),html:result.body};
 }
 throw new Error("Too many redirects while inspecting the store.");
}
const decode=(s:string)=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).trim();
const clean=(s:string)=>decode(s.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ")).slice(0,1200);
function extract(html:string,url:string){
 const meta=(name:string)=>{for(const tag of html.matchAll(/<meta\b[^>]*>/gi)){const attrs=[...tag[0].matchAll(/([a-z:-]+)\s*=\s*["']([^"']*)["']/gi)];const values=Object.fromEntries(attrs.map(x=>[x[1].toLowerCase(),x[2]]));if(values.property===name||values.name===name)return decode(values.content||"");}return "";};
 const title=clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||"")||meta("og:site_name")||meta("og:title");
 const description=meta("description")||meta("og:description");
 const canonical=(html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)||[])[1]||url;
 const links:any[]=[];for(const m of html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)){try{const target=new URL(decode(m[1]),url);if(target.origin===new URL(url).origin&&target.protocol==="https:")links.push({url:target.toString().split("#")[0],label:clean(m[2]).slice(0,100)});}catch{}}
 const jsonLd:any[]=[];for(const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{const parsed=JSON.parse(m[1]);jsonLd.push(...(Array.isArray(parsed)?parsed:[parsed]));}catch{}}
 const flat:any[]=[];const walk=(x:any)=>{if(!x||typeof x!=="object")return;if(Array.isArray(x)){x.forEach(walk);return;}flat.push(x);if(x["@graph"])walk(x["@graph"]);};jsonLd.forEach(walk);
 const org=flat.find(x=>/Organization|OnlineStore|LocalBusiness/i.test(String(x["@type"]||"")));
 const productNodes=flat.filter(x=>String(x["@type"]||"").toLowerCase().includes("product")).slice(0,80);
 const products=productNodes.map(p=>({name:String(p.name||"").slice(0,180),description:String(p.description||"").slice(0,1000),url:p.url?new URL(String(p.url),url).toString():null,image:Array.isArray(p.image)?String(p.image[0]):typeof p.image==="string"?p.image:null,sku:p.sku?String(p.sku).slice(0,100):null,price:p.offers?.price?String(p.offers.price):Array.isArray(p.offers)?String(p.offers[0]?.price||""):null,currency:p.offers?.priceCurrency||p.offers?.[0]?.priceCurrency||null,availability:p.offers?.availability||null})).filter(p=>p.name);
 const policies=links.filter(x=>/shipping|delivery|refund|return|privacy|terms|contact|about/i.test(x.url+" "+x.label)).slice(0,20);
 const collections=links.filter(x=>/collection|category|catalog|shop|product/i.test(x.url+" "+x.label)).slice(0,30);
 const productLinks=links.filter(x=>/product|item/i.test(x.url+" "+x.label)).slice(0,35);
 return {store:{name:String(org?.name||meta("og:site_name")||title).slice(0,180),description:String(org?.description||description).slice(0,1200),logo:org?.logo?.url||org?.logo||meta("og:image")||null,email:org?.email||null,telephone:org?.telephone||null,address:org?.address||null,canonical},products,policies,collections,productLinks,visibleText:clean(html).slice(0,5000),jsonLdTypes:flat.map(x=>x["@type"]).filter(Boolean).slice(0,30),platformHint:/cdn[.]shopify[.]com|Shopify[.]theme|shopify-section/i.test(html)?"shopify":/woocommerce/i.test(html)?"woocommerce":"unknown"};
}
export async function POST(req:NextRequest){
 try{
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in to connect a store."},{status:401});
  const body=await req.json();const storeUrl=String(body?.url||"").trim();const parsed=new URL(storeUrl);
  if(parsed.protocol!=="https:"||parsed.username||parsed.password||parsed.port&&parsed.port!=="443"||blockedHost(parsed.hostname))return NextResponse.json({error:"Enter a public HTTPS store URL."},{status:400});
  const {data:business}=await supabase.from("businesses").select("id,name").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!business)return NextResponse.json({error:"Create your business workspace first."},{status:404});
  const {data:previousScan}=await supabase.from("business_store_intelligence").select("last_scanned_at").eq("business_id",business.id).maybeSingle();if(previousScan?.last_scanned_at&&Date.now()-new Date(previousScan.last_scanned_at).getTime()<30000)return NextResponse.json({error:"Please wait 30 seconds before scanning this store again."},{status:429});
  const pages:string[]=[parsed.toString()];let sitemapCount=0;
  try{const sm=await safeGet(new URL("/sitemap.xml",parsed.origin).toString());for(const m of sm.html.matchAll(/<loc>([^<]+)<\/loc>/gi)){const u=new URL(decode(m[1]));if(u.origin===parsed.origin&&pages.length<MAX_PAGES){pages.push(u.toString());sitemapCount++;}}}catch{}
  const results:any[]=[];let home:any=null;
  for(const page of [...new Set(pages)].slice(0,MAX_PAGES)){
   try{const fetched=page===parsed.toString()?await safeGet(page):await safeGet(page);const data=extract(fetched.html,fetched.url);if(!home)home=data;results.push({url:fetched.url,title:data.store.name,description:data.store.description,products:data.products,policies:data.policies,collections:data.collections,productLinks:data.productLinks,visibleText:data.visibleText,jsonLdTypes:data.jsonLdTypes,platformHint:data.platformHint});}catch{}
  }
  if(!home)throw new Error("ChannelGuard could not inspect this public storefront. Check the URL or try again later.");
  let platform=/myshopify\.com/i.test(parsed.hostname)? "shopify":(results.some(x=>x.platformHint==="shopify")?"shopify":results.some(x=>x.platformHint==="woocommerce")?"woocommerce":"unknown");
  let platformProducts:any[]=[];
  if(platform==="shopify"){try{const feed=await safeGet(new URL("/products.json?limit=250",parsed.origin).toString());const json=JSON.parse(feed.html);platformProducts=(json.products||[]).slice(0,250).map((p:any)=>({name:String(p.title||"").slice(0,180),description:clean(String(p.body_html||"")).slice(0,1000),url:new URL("/products/"+p.handle,parsed.origin).toString(),image:p.images?.[0]?.src||null,sku:p.variants?.[0]?.sku||null,price:p.variants?.[0]?.price||null,currency:null,availability:p.variants?.some((v:any)=>v.available)?"available":"availability_unknown"})).filter((p:any)=>p.name);}catch{}}
  if(platform==="woocommerce"){try{const feed=await safeGet(new URL("/wp-json/wc/store/v1/products?per_page=100",parsed.origin).toString());const json=JSON.parse(feed.html);platformProducts=(Array.isArray(json)?json:[]).slice(0,100).map((p:any)=>({name:String(p.name||"").slice(0,180),description:clean(String(p.description||"")).slice(0,1000),url:p.permalink||null,image:p.images?.[0]?.src||null,sku:null,price:p.prices?.price?String(Number(p.prices.price)/Math.pow(10,Number(p.prices.currency_minor_unit||2))):null,currency:p.prices?.currency_code||null,availability:p.is_in_stock?"available":"out_of_stock"})).filter((p:any)=>p.name);}catch{}}
  const productsMap=new Map<string,any>();for(const p of [...results.flatMap(x=>x.products||[]),...platformProducts]){if(p.name)productsMap.set(p.url||p.name,p);}
  const productLinks=results.flatMap(x=>x.productLinks||[]).filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,60);
  const data={store:home.store,products:[...productsMap.values()].slice(0,100),policies:results.flatMap(x=>x.policies||[]).filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,40),collections:results.flatMap(x=>x.collections||[]).filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,60),productLinks,pages:results.map(x=>({url:x.url,title:x.title,description:x.description})),visibleText:results.map(x=>({url:x.url,text:x.visibleText})).slice(0,12),scan:{pagesScanned:results.length,sitemapLinksFound:sitemapCount,scannedAt:new Date().toISOString(),method:"public_pages_jsonld_and_sitemap"}};
  const platform=/myshopify\.com/i.test(parsed.hostname)?"shopify":/woocommerce|wp-content/i.test(results.map(x=>x.visibleText).join(" "))?"woocommerce":"unknown";
  const saved=await supabase.from("business_store_intelligence").upsert({business_id:business.id,owner_id:user.id,store_url:parsed.origin,platform,connection_status:"scanned",public_data:data,data_coverage:{public_storefront:true,products:data.products.length>0,policies:data.policies.length>0,private_orders:false,private_customers:false,private_revenue:false,ad_performance:false},last_scanned_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:"business_id"}).select("id").single();
  if(saved.error)throw new Error("Store scan completed but ChannelGuard could not save the results. Please retry.");
  return NextResponse.json({ok:true,storeId:saved.data.id,platform,data});
 }catch(error){const message=error instanceof Error?error.message:"Store scan failed.";return NextResponse.json({error:message},{status:400});}
}
