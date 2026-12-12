"use client";
import {useState} from "react";
import {StoreIntelligence} from "@/components/store-intelligence";
import {SelarConnection} from "@/components/selar-connection";
import {UniversalStoreConnections} from "@/components/universal-store-connections";
import {createClient} from "@/lib/supabase/client";
type Profile={industry:string;business_model:string;target_audience:string;customer_pain_points:string;value_proposition:string;goals:unknown;marketing_channels:string[];challenges:string};
type Product={id:string;name:string;description:string;product_type:string;price:number|null;currency:string;target_customer:string;status:string;url:string};
type Memory={id:string;memory_type:string;content:string;importance:number;is_active:boolean;created_at:string};
type StoreRecord={store_url:string;platform:string;connection_status:string;public_data:{store?:{name?:string;description?:string;logo?:string|null;email?:string|null;telephone?:string|null;canonical?:string};products?:Array<{name:string;description?:string;price?:string|null;currency?:string|null;url?:string|null;image?:string|null;availability?:string|null}>;policies?:Array<{url:string;label:string}>;collections?:Array<{url:string;label:string}>;productLinks?:Array<{url:string;label:string}>;pages?:Array<{url:string;title:string;description:string}>;scan?:{pagesScanned:number;scannedAt:string;method:string}};data_coverage:Record<string,boolean>;last_scanned_at:string|null};
type SelarEvent={id:string;event_type:string;order_reference:string|null;product_name:string|null;amount:number|null;currency:string|null;occurred_at:string};
type SelarRecord={status:string;webhook_url:string;last_event_at:string|null};
type Props={businessId:string;ownerId:string;businessName:string;initialProfile:Profile;initialProducts:Product[];initialMemories:Memory[];initialStore:StoreRecord|null;initialSelar:SelarRecord|null;initialSelarEvents:SelarEvent[]};
const blankProduct={name:"",description:"",product_type:"product",price:"",currency:"USD",target_customer:"",status:"active",url:""};
const blankMemory={memory_type:"fact",content:"",importance:3};
export function BusinessBrain({businessId,ownerId,businessName,initialProfile,initialProducts,initialMemories,initialStore,initialSelar,initialSelarEvents}:Props){
 const [profile,setProfile]=useState<Profile>(initialProfile);
 const [goalsText,setGoalsText]=useState(Array.isArray(initialProfile.goals)?initialProfile.goals.map(x=>String(x)).join("\n"):"");
 const [channelsText,setChannelsText]=useState((initialProfile.marketing_channels||[]).join(", "));
 const [products,setProducts]=useState(initialProducts);
 const [memories,setMemories]=useState(initialMemories);
 const [product,setProduct]=useState(blankProduct);
 const [memory,setMemory]=useState(blankMemory);
 const [busy,setBusy]=useState("");
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [supabase]=useState(()=>createClient());
 function patch(key:keyof Profile,value:string){setProfile(p=>({...p,[key]:value}));}
 async function saveProfile(e:React.FormEvent){e.preventDefault();setBusy("profile");setError("");setNotice("");
  const goals=goalsText.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,12);
  const marketing_channels=channelsText.split(",").map(x=>x.trim()).filter(Boolean).slice(0,20);
  const result=await supabase.from("business_profiles").upsert({business_id:businessId,owner_id:ownerId,...profile,goals,marketing_channels},{onConflict:"business_id"});
  setBusy("");if(result.error){setError("We couldn't save your business profile. Please retry.");return;}
  setProfile(p=>({...p,goals,marketing_channels}));setNotice("Business Brain profile saved.");
 }
 async function addProduct(e:React.FormEvent){e.preventDefault();setBusy("product");setError("");setNotice("");
  const price=product.price.trim()===""?null:Number(product.price);
  if(price!==null&&(!Number.isFinite(price)||price<0)){setBusy("");setError("Enter a valid non-negative price.");return;}
  const result=await supabase.from("business_products").insert({business_id:businessId,owner_id:ownerId,...product,price}).select("id,name,description,product_type,price,currency,target_customer,status,url").single();
  setBusy("");if(result.error||!result.data){setError("The product or offer could not be saved.");return;}
  setProducts(p=>[result.data,...p]);setProduct(blankProduct);setNotice("Product or offer added.");
 }
 async function removeProduct(id:string){setBusy(id);setError("");const result=await supabase.from("business_products").delete().eq("id",id).eq("business_id",businessId);setBusy("");if(result.error){setError("Could not remove this product.");return;}setProducts(p=>p.filter(x=>x.id!==id));setNotice("Product removed.");}
 async function addMemory(e:React.FormEvent){e.preventDefault();setBusy("memory");setError("");setNotice("");
  const result=await supabase.from("business_context_memory").insert({business_id:businessId,owner_id:ownerId,...memory,content:memory.content.trim(),source:"user_entered"}).select("id,memory_type,content,importance,is_active,created_at").single();
  setBusy("");if(result.error||!result.data){setError("This memory could not be saved.");return;}setMemories(m=>[result.data,...m]);setMemory(blankMemory);setNotice("Business memory saved. ChannelGuard tools can now use it.");
 }
 async function toggleMemory(item:Memory){setBusy(item.id);setError("");const result=await supabase.from("business_context_memory").update({is_active:!item.is_active}).eq("id",item.id).eq("business_id",businessId);setBusy("");if(result.error){setError("Could not update this memory.");return;}setMemories(m=>m.map(x=>x.id===item.id?{...x,is_active:!x.is_active}:x));setNotice(item.is_active?"Memory archived.":"Memory restored.");}
 const activeMemories=memories.filter(x=>x.is_active);
 const storeProducts=initialStore?.public_data?.products||[];
 const storeEvents=initialSelarEvents||[];
 const completeness=[profile.industry,profile.business_model,profile.target_audience,profile.customer_pain_points,profile.value_proposition,goalsText,channelsText,profile.challenges].filter(x=>String(x||"").trim()).length;
 const brainScore=Math.round(completeness/8*100);
 const priorities=[
  ...(!profile.target_audience.trim()?[{title:"Define your ideal customer",why:"Without a clear buyer, product positioning and marketing stay broad.",action:"Describe who buys, what they need and what makes them choose."}]:[]),
  ...(!profile.value_proposition.trim()?[{title:"Clarify your value proposition",why:"Customers need a clear reason to choose your offer.",action:"State the problem solved, the outcome and why your offer is credible."}]:[]),
  ...(!products.length&&!storeProducts.length?[{title:"Add your products or services",why:"ChannelGuard cannot evaluate an offer it cannot see.",action:"Add an offer manually or scan your public storefront."}]:[]),
  ...(!profile.marketing_channels?.length?[{title:"Record your acquisition channels",why:"The Brain cannot compare or improve channels it does not know you use.",action:"Add the channels where you currently reach customers."}]:[]),
  ...(!profile.goals||!Array.isArray(profile.goals)||!profile.goals.length?[{title:"Set a measurable business goal",why:"A target gives Growth Pilot a basis for prioritising actions.",action:"Add one measurable goal with a target and timeframe."}]:[])
 ].slice(0,4);
 const verifiedRevenueEvents=storeEvents.filter(x=>x.amount!==null&&x.currency);
 const currencies=[...new Set(verifiedRevenueEvents.map(x=>x.currency).filter(Boolean))];
 const eventRevenue=currencies.length===1?verifiedRevenueEvents.reduce((sum,x)=>sum+Number(x.amount||0),0):null;
 const brainPrompt=(prompt:string)=>"/nexa?prompt="+encodeURIComponent(prompt);
 const field=(label:string,key:keyof Profile,placeholder:string)=><div className="auth-field"><label>{label}</label><textarea className="auth-input auth-textarea" rows={3} maxLength={2000} value={String(profile[key]??"")} placeholder={placeholder} onChange={e=>patch(key,e.target.value)}/></div>;
 return <div className="cg-brain-stack">
  <section className="cg-coming-panel cg-brain-intro"><div className="cg-overline">SHARED BUSINESS INTELLIGENCE</div><h2>{businessName}</h2><p>This is the shared source of truth for NEXA and all ChannelGuard pillars. Only information you add or confirm is saved as business context.</p><div className="cg-brain-stats"><span><b>{products.length}</b> products & offers</span><span><b>{memories.filter(x=>x.is_active).length}</b> active memories</span><span><b>6</b> connected pillars</span></div></section>
  {notice&&<p className="cg-brain-notice" role="status">{notice}</p>}{error&&<p className="auth-message" role="alert">{error}</p>}
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">LIVE BUSINESS DIAGNOSIS</div><h2>What your Business Brain understands</h2><p>This diagnosis is calculated from the business profile, offers, saved memories and connected store records currently available.</p><div className="cg-brain-stats"><span><b>{brainScore}%</b>Profile completeness</span><span><b>{products.length+storeProducts.length}</b>Known offers</span><span><b>{activeMemories.length}</b>Active business facts</span><span><b>{storeEvents.length}</b>Store events received</span></div><div className="cg-brain-list">{priorities.length?priorities.map((item,i)=><article className="cg-brain-item" key={item.title}><div><b>{i+1}. {item.title}</b><p>{item.why}</p><span>Next action: {item.action}</span></div><a className="cg-brain-text-button" href={brainPrompt("Help me complete this business priority: "+item.title+". "+item.action)}>Work on it ↗</a></article>):<p className="cg-brain-empty">Your core business profile is populated. Next, use Growth Pilot to assess performance and prioritise growth.</p>}</div>{eventRevenue!==null&&<p>Recorded Selar sales total: <strong>{currencies[0]} {eventRevenue.toLocaleString()}</strong> across events received. This is not lifetime revenue unless all sales have been connected.</p>}{currencies.length>1&&<p>Sales events contain multiple currencies, so the Brain will not combine their amounts.</p>}<div className="cg-brain-two-col"><a className="auth-submit" href={brainPrompt("Act as my business strategist. Analyse my complete Business Brain context, identify the biggest business bottleneck, and give me a prioritised 7-day action plan with specific deliverables.")}>Ask NEXA for a business diagnosis ↗</a><a className="auth-submit" href="/growthpilot">Analyse performance in Growth Pilot ↗</a></div></section>
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">BUSINESS STRATEGY GUIDES</div><h2>Turn your business data into a practical plan</h2><p>NEXA uses your saved audience, offers, store catalogue and connected performance records. It must separate known facts from hypotheses where customer research is missing.</p><div className="cg-brain-two-col"><article className="cg-brain-item"><div><b>Know your best-fit customers</b><p>Get likely buyer segments, needs, buying objections, product-to-audience fit and the evidence gaps to research next.</p><a className="cg-brain-text-button" href={brainPrompt("Using my Business Brain, create a practical audience guide. Identify my strongest likely buyer segments from my actual products, offer, industry and customer information. For each segment give their needs, buying triggers, objections, best-fit offer and where I could reach them. Clearly separate evidence from hypotheses and tell me the single audience segment to prioritise first.")}>Build my audience guide ↗</a></div></article><article className="cg-brain-item"><div><b>Know how to advertise</b><p>Get one priority channel, campaign angle, sample ad, offer, test budget guardrails and success metric based on your business constraints.</p><a className="cg-brain-text-button" href={brainPrompt("Create an advertising playbook for my actual business using my products, target audience, value proposition, marketing channels, constraints and recorded performance. Recommend one best-fit channel and explain why; define the audience, campaign objective, message angle, offer, sample ad copy, landing-page improvement and the metric to track. Do not assume I have a large budget or tell me to spend blindly. Clearly mark anything not supported by my data.")}>Build my advertising guide ↗</a></div></article></div><div className="cg-brain-two-col"><a className="auth-submit" href="/growthpilot">View business health and performance ↗</a><a className="auth-submit" href={brainPrompt("Give me a concise business health diagnosis from my connected records. Classify performance as growing, declining, stagnant or insufficient data only if comparable dated figures support it. Show the exact comparison, identify the biggest bottleneck and give me the three highest-priority actions.")}>Diagnose my business ↗</a></div></section>
  <UniversalStoreConnections/>
  <SelarConnection initialConnection={initialSelar} initialEvents={initialSelarEvents}/>
  <StoreIntelligence initialStore={initialStore}/>
    <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">01 · BUSINESS PROFILE</div><h2>What should ChannelGuard know?</h2><p>These details inform NEXA and every connected ChannelGuard tool about what you do, who you serve and what you are trying to achieve.</p>
   <form className="setup-form" onSubmit={saveProfile}>
    <div className="auth-field"><label>Industry</label><input className="auth-input" maxLength={120} value={profile.industry} onChange={e=>patch("industry",e.target.value)} placeholder="e.g. Digital publishing, fashion, software"/></div>
    <div className="auth-field"><label>Business model</label><input className="auth-input" maxLength={120} value={profile.business_model} onChange={e=>patch("business_model",e.target.value)} placeholder="e.g. Direct sales, subscriptions, affiliate commissions"/></div>
    {field("Ideal customers / target audience","target_audience","Who do you serve? What do they need?")}
    {field("Customer problems","customer_pain_points","What problems are customers trying to solve?")}
    {field("Value proposition","value_proposition","Why should customers choose your product or service?")}
    <div className="auth-field"><label>Business goals (one per line, up to 12)</label><textarea className="auth-input auth-textarea" rows={3} maxLength={2400} value={goalsText} onChange={e=>setGoalsText(e.target.value)} placeholder={"Launch a new product\nReach 100 customers"}/></div>
    <div className="auth-field"><label>Marketing channels (comma-separated)</label><input className="auth-input" maxLength={1000} value={channelsText} onChange={e=>setChannelsText(e.target.value)} placeholder="Email, Instagram, search, partnerships"/></div>
    {field("Current challenges and constraints","challenges","What is holding the business back? Include practical limits.")}
    <button className="auth-submit" disabled={busy==="profile"}>{busy==="profile"?"Saving profile…":"Save business profile"}</button>
   </form>
  </section>
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">02 · PRODUCTS & OFFERS</div><h2>What do you sell?</h2><p>Add the products, services, courses or offers that ChannelGuard should understand and use across its tools.</p>
   <div className="cg-brain-list">{products.map(item=><article className="cg-brain-item" key={item.id}><div><b>{item.name}</b><span>{item.product_type.replaceAll("_"," ")} · {item.status}{item.price!==null?" · "+item.currency+" "+Number(item.price).toFixed(2):""}</span>{item.description&&<p>{item.description}</p>}</div><button type="button" className="cg-brain-text-button" disabled={busy===item.id} onClick={()=>void removeProduct(item.id)}>{busy===item.id?"Removing…":"Remove"}</button></article>)}{!products.length&&<p className="cg-brain-empty">No products or offers added yet.</p>}</div>
   <form className="setup-form cg-brain-product-form" onSubmit={addProduct}>
    <div className="auth-field"><label>Product / offer name</label><input className="auth-input" required maxLength={160} value={product.name} onChange={e=>setProduct(p=>({...p,name:e.target.value}))}/></div>
    <div className="auth-field"><label>Type</label><select className="auth-input auth-select" value={product.product_type} onChange={e=>setProduct(p=>({...p,product_type:e.target.value}))}><option value="product">Physical product</option><option value="digital_product">Digital product</option><option value="service">Service</option><option value="course">Course</option><option value="offer">Other offer</option></select></div>
    <div className="cg-brain-two-col"><div className="auth-field"><label>Price (optional)</label><input className="auth-input" type="number" min="0" step="0.01" value={product.price} onChange={e=>setProduct(p=>({...p,price:e.target.value}))}/></div><div className="auth-field"><label>Currency</label><select className="auth-input auth-select" value={product.currency} onChange={e=>setProduct(p=>({...p,currency:e.target.value}))}><option>USD</option><option>NGN</option><option>EUR</option><option>GBP</option><option>CAD</option><option>AUD</option></select></div></div>
    <div className="auth-field"><label>Description</label><textarea className="auth-input auth-textarea" rows={2} maxLength={2000} value={product.description} onChange={e=>setProduct(p=>({...p,description:e.target.value}))}/></div>
    <div className="auth-field"><label>Best-fit customer</label><input className="auth-input" maxLength={1000} value={product.target_customer} onChange={e=>setProduct(p=>({...p,target_customer:e.target.value}))}/></div>
    <div className="auth-field"><label>Product link (optional)</label><input className="auth-input" type="url" maxLength={2048} value={product.url} onChange={e=>setProduct(p=>({...p,url:e.target.value}))}/></div>
    <button className="auth-submit" disabled={busy==="product"}>{busy==="product"?"Adding…":"Add product or offer"}</button>
   </form>
  </section>
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">03 · PERSISTENT BUSINESS MEMORY</div><h2>What should ChannelGuard remember?</h2><p>Add durable facts, preferences, decisions, goals or constraints. Memories are only saved when you enter them here; all ChannelGuard pillars use this shared context.</p>
   <div className="cg-brain-list">{memories.map(item=><article className={item.is_active?"cg-brain-item":"cg-brain-item is-archived"} key={item.id}><div><b>{item.memory_type} · importance {item.importance}/5</b><p>{item.content}</p><span>{item.is_active?"Active memory":"Archived memory"}</span></div><button type="button" className="cg-brain-text-button" disabled={busy===item.id} onClick={()=>void toggleMemory(item)}>{item.is_active?"Archive":"Restore"}</button></article>)}{!memories.length&&<p className="cg-brain-empty">No saved business memories yet.</p>}</div>
   <form className="setup-form" onSubmit={addMemory}><div className="auth-field"><label>Memory type</label><select className="auth-input auth-select" value={memory.memory_type} onChange={e=>setMemory(m=>({...m,memory_type:e.target.value}))}><option value="fact">Business fact</option><option value="preference">Preference</option><option value="decision">Decision</option><option value="goal">Goal</option><option value="constraint">Constraint</option></select></div><div className="auth-field"><label>Memory</label><textarea className="auth-input auth-textarea" required maxLength={1200} rows={3} value={memory.content} onChange={e=>setMemory(m=>({...m,content:e.target.value}))} placeholder="e.g. We do not use paid influencer campaigns."/></div><div className="auth-field"><label>Importance</label><select className="auth-input auth-select" value={memory.importance} onChange={e=>setMemory(m=>({...m,importance:Number(e.target.value)}))}><option value={1}>1 · Low</option><option value={2}>2</option><option value={3}>3 · Normal</option><option value={4}>4</option><option value={5}>5 · Critical</option></select></div><button className="auth-submit" disabled={busy==="memory"}>{busy==="memory"?"Saving…":"Save memory"}</button></form>
  </section>
  <p className="cg-brain-footnote">Your workspace owns this information. Edit your profile, remove products and archive memories at any time. Changes are recorded in the business context audit history.</p>
 </div>;
}
