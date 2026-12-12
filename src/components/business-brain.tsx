"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Profile={industry:string;business_model:string;target_audience:string;customer_pain_points:string;value_proposition:string;goals:unknown;marketing_channels:string[];challenges:string};
type Product={id:string;name:string;description:string;product_type:string;price:number|null;currency:string;target_customer:string;status:string;url:string};
type Memory={id:string;memory_type:string;content:string;importance:number;is_active:boolean;created_at:string};
type Props={businessId:string;ownerId:string;businessName:string;initialProfile:Profile;initialProducts:Product[];initialMemories:Memory[]};
const blankProduct={name:"",description:"",product_type:"product",price:"",currency:"USD",target_customer:"",status:"active",url:""};
const blankMemory={memory_type:"fact",content:"",importance:3};
export function BusinessBrain({businessId,ownerId,businessName,initialProfile,initialProducts,initialMemories}:Props){
 const [profile,setProfile]=useState<Profile>(initialProfile);
 const [goalsText,setGoalsText]=useState(Array.isArray(initialProfile.goals)?initialProfile.goals.map(x=>String(x)).join("\n"):"");
 const [channelsText,setChannelsText]=useState((initialProfile.marketing_channels||[]).join(", "));
 const [products,setProducts]=useState(initialProducts);
 const [memories,setMemories]=useState(initialMemories);
 const [product,setProduct]=useState(blankProduct);
 const [memory,setMemory]=useState(blankMemory);\n const [websiteUrl,setWebsiteUrl]=useState("");\n const [importing,setImporting]=useState(false);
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
 async function importWebsite(e:React.FormEvent){e.preventDefault();setImporting(true);setError("");setNotice("");\n  try{const response=await fetch("/api/business-brain/import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({businessId,url:websiteUrl})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Website import failed.");setNotice(data.note||"Website information added to ChannelGuard Business Brain.");setWebsiteUrl("");window.location.reload();}catch(err){setError(err instanceof Error?err.message:"Website import failed.");}finally{setImporting(false);}\n }\n async function addProduct(e:React.FormEvent){e.preventDefault();setBusy("product");setError("");setNotice("");
  const price=product.price.trim()===""?null:Number(product.price);
  if(price!==null&&(!Number.isFinite(price)||price<0)){setBusy("");setError("Enter a valid non-negative price.");return;}
  const result=await supabase.from("business_products").insert({business_id:businessId,owner_id:ownerId,...product,price}).select("id,name,description,product_type,price,currency,target_customer,status,url").single();
  setBusy("");if(result.error||!result.data){setError("The product or offer could not be saved.");return;}
  setProducts(p=>[result.data,...p]);setProduct(blankProduct);setNotice("Product or offer added.");
 }
 async function removeProduct(id:string){setBusy(id);setError("");const result=await supabase.from("business_products").delete().eq("id",id).eq("business_id",businessId);setBusy("");if(result.error){setError("Could not remove this product.");return;}setProducts(p=>p.filter(x=>x.id!==id));setNotice("Product removed.");}
 async function addMemory(e:React.FormEvent){e.preventDefault();setBusy("memory");setError("");setNotice("");
  const result=await supabase.from("business_context_memory").insert({business_id:businessId,owner_id:ownerId,...memory,content:memory.content.trim(),source:"user_entered"}).select("id,memory_type,content,importance,is_active,created_at").single();
  setBusy("");if(result.error||!result.data){setError("This memory could not be saved.");return;}setMemories(m=>[result.data,...m]);setMemory(blankMemory);setNotice("Business memory saved. NEXA can now use it.");
 }
 async function toggleMemory(item:Memory){setBusy(item.id);setError("");const result=await supabase.from("business_context_memory").update({is_active:!item.is_active}).eq("id",item.id).eq("business_id",businessId);setBusy("");if(result.error){setError("Could not update this memory.");return;}setMemories(m=>m.map(x=>x.id===item.id?{...x,is_active:!x.is_active}:x));setNotice(item.is_active?"Memory archived.":"Memory restored.");}
 const field=(label:string,key:keyof Profile,placeholder:string)=><div className="auth-field"><label>{label}</label><textarea className="auth-input auth-textarea" rows={3} maxLength={2000} value={String(profile[key]??"")} placeholder={placeholder} onChange={e=>patch(key,e.target.value)}/></div>;
 return <div className="cg-brain-stack">
  <section className="cg-coming-panel cg-brain-intro"><div className="cg-overline">SHARED BUSINESS INTELLIGENCE</div><h2>{businessName}</h2><p>This is the shared source of truth for NEXA and ChannelGuard&apos;s six pillars. Only information you add or confirm is saved as business context.</p><div className="cg-brain-stats"><span><b>{products.length}</b> products & offers</span><span><b>{memories.filter(x=>x.is_active).length}</b> active memories</span><span><b>6</b> connected pillars</span></div></section>
  {notice&&<p className="cg-brain-notice" role="status">{notice}</p>}{error&&<p className="auth-message" role="alert">{error}</p>}
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">CONNECT YOUR BUSINESS</div><h2>Import your public website</h2><p>Give ChannelGuard a starting point by importing the public pages that describe your business and offers. This is free and does not require a Shopify, Selar or Meta subscription. You can also add products manually below.</p><form className="setup-form" onSubmit={importWebsite}><div className="auth-field"><label htmlFor="cg-business-website">Website or store URL</label><input id="cg-business-website" className="auth-input" type="url" required maxLength={2048} value={websiteUrl} onChange={e=>setWebsiteUrl(e.target.value)} placeholder="https://yourwebsite.com"/></div><button className="auth-submit" disabled={importing||!websiteUrl.trim()}>{importing?"Importing website…":"Import website into ChannelGuard"}</button></form><p className="cg-brain-footnote">Only public webpages are imported. Password-protected stores, private dashboards and customer records are not accessed. Review imported information and remove anything inaccurate.</p></section>\n    <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">01 · BUSINESS PROFILE</div><h2>What should ChannelGuard know?</h2><p>These details help the AI understand what you do, who you serve and what you are trying to achieve.</p>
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
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">02 · PRODUCTS & OFFERS</div><h2>What do you sell?</h2><p>Add the products, services, courses or offers that your business wants NEXA to understand.</p>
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
  <section className="cg-coming-panel cg-brain-panel"><div className="cg-overline">03 · PERSISTENT BUSINESS MEMORY</div><h2>What should NEXA remember?</h2><p>Add durable facts, preferences, decisions, goals or constraints. Memories are only saved when you enter them here; NEXA cannot silently create or change them.</p>
   <div className="cg-brain-list">{memories.map(item=><article className={item.is_active?"cg-brain-item":"cg-brain-item is-archived"} key={item.id}><div><b>{item.memory_type} · importance {item.importance}/5</b><p>{item.content}</p><span>{item.is_active?"Active memory":"Archived memory"}</span></div><button type="button" className="cg-brain-text-button" disabled={busy===item.id} onClick={()=>void toggleMemory(item)}>{item.is_active?"Archive":"Restore"}</button></article>)}{!memories.length&&<p className="cg-brain-empty">No saved business memories yet.</p>}</div>
   <form className="setup-form" onSubmit={addMemory}><div className="auth-field"><label>Memory type</label><select className="auth-input auth-select" value={memory.memory_type} onChange={e=>setMemory(m=>({...m,memory_type:e.target.value}))}><option value="fact">Business fact</option><option value="preference">Preference</option><option value="decision">Decision</option><option value="goal">Goal</option><option value="constraint">Constraint</option></select></div><div className="auth-field"><label>Memory</label><textarea className="auth-input auth-textarea" required maxLength={1200} rows={3} value={memory.content} onChange={e=>setMemory(m=>({...m,content:e.target.value}))} placeholder="e.g. We do not use paid influencer campaigns."/></div><div className="auth-field"><label>Importance</label><select className="auth-input auth-select" value={memory.importance} onChange={e=>setMemory(m=>({...m,importance:Number(e.target.value)}))}><option value={1}>1 · Low</option><option value={2}>2</option><option value={3}>3 · Normal</option><option value={4}>4</option><option value={5}>5 · Critical</option></select></div><button className="auth-submit" disabled={busy==="memory"}>{busy==="memory"?"Saving…":"Save memory"}</button></form>
  </section>
  <p className="cg-brain-footnote">Your workspace owns this information. Edit your profile, remove products and archive memories at any time. Changes are recorded in the business context audit history.</p>
 </div>;
}
