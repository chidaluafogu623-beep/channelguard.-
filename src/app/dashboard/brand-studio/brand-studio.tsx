"use client";

import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

type Theme="buyers"|"sellers"|"growth"|"marketplace";

export function BrandStudio(){
 const router=useRouter();
 const [theme,setTheme]=useState<Theme>("buyers");
 const [headline,setHeadline]=useState("");
 const [subheadline,setSubheadline]=useState("");
 const [cta,setCta]=useState("Explore VANTORA");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("Preparing your brand studio…");
 const [pngUrl,setPngUrl]=useState("");
 const [svgUrl,setSvgUrl]=useState("");

 useEffect(()=>{createClient().auth.getUser().then(({data,error})=>{if(error||!data.user)router.replace("/login");else setMessage("Ready. Choose a theme and create your campaign artwork.");}).catch(()=>router.replace("/login"));},[router]);

 async function generate(){
  setBusy(true);setMessage("Generating artwork and uploading media…");setPngUrl("");setSvgUrl("");
  try{
   const sb=createClient();
   const {data:{session}}=await sb.auth.getSession();
   if(!session?.access_token)throw new Error("Your session has expired. Sign in again.");
   const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/vantora-artwork",{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token,"apikey":process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||""},
    body:JSON.stringify({theme,headline:headline.trim()||undefined,subheadline:subheadline.trim()||undefined,cta:cta.trim()||"Explore VANTORA"})
   });
   const result=await response.json();
   if(!response.ok||!result.success||!result.publicUrl)throw new Error(result.error||"Artwork generation failed.");
   setSvgUrl(result.publicUrl);
   const svgResponse=await fetch(result.publicUrl);
   if(!svgResponse.ok)throw new Error("Artwork uploaded, but preview could not be loaded.");
   const objectUrl=URL.createObjectURL(await svgResponse.blob());
   try{
    const img=new Image();img.src=objectUrl;await img.decode();
    const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("PNG conversion is unavailable in this browser.");
    ctx.drawImage(img,0,0,1080,1350);
    const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG conversion failed.")),"image/png"));
    const path="social/"+theme+"/vantora-"+crypto.randomUUID()+".png";
    const {error}=await sb.storage.from("vantora-media").upload(path,png,{contentType:"image/png",cacheControl:"31536000",upsert:false});
    if(error)throw error;
    const {data}=sb.storage.from("vantora-media").getPublicUrl(path);
    setPngUrl(data.publicUrl);setMessage("Success: artwork generated, converted to PNG and uploaded to vantora-media.");
   }finally{URL.revokeObjectURL(objectUrl);}
  }catch(e){setMessage(e instanceof Error?e.message:"Artwork creation failed.");}
  finally{setBusy(false);}
 }

 const field:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:13,borderRadius:10,border:"1px solid #35558c",background:"#0b1937",color:"#fff",font:"inherit"};
 return <div style={{maxWidth:760,margin:"0 auto"}}>
  <div className="cg-overline">VANTORA · CREATIVE WORKSPACE</div>
  <h1>Brand Studio</h1>
  <p className="cg-coming-description">Create branded campaign artwork in VANTORA&apos;s royal-blue identity. Finished PNG files are stored in your existing public media bucket.</p>
  <section style={{marginTop:24,padding:22,borderRadius:18,border:"1px solid #34517f",background:"rgba(12,28,61,.75)"}}>
   <label style={{display:"block",fontWeight:700,marginBottom:8}}>Campaign theme</label>
   <select value={theme} onChange={e=>setTheme(e.target.value as Theme)} style={field}>
    <option value="buyers">Buyer discovery</option><option value="sellers">Seller onboarding</option><option value="growth">Business growth</option><option value="marketplace">Marketplace education</option>
   </select>
   <label style={{display:"block",fontWeight:700,margin:"16px 0 8px"}}>Headline (optional)</label>
   <input value={headline} onChange={e=>setHeadline(e.target.value)} maxLength={72} placeholder="Use the theme's default headline" style={field}/>
   <label style={{display:"block",fontWeight:700,margin:"16px 0 8px"}}>Supporting text (optional)</label>
   <textarea value={subheadline} onChange={e=>setSubheadline(e.target.value)} maxLength={140} rows={3} placeholder="Use the theme's default supporting text" style={field}/>
   <label style={{display:"block",fontWeight:700,margin:"16px 0 8px"}}>Call-to-action text</label>
   <input value={cta} onChange={e=>setCta(e.target.value)} maxLength={32} style={field}/>
   <button disabled={busy} onClick={generate} style={{width:"100%",marginTop:20,padding:15,border:0,borderRadius:11,background:busy?"#7488aa":"#7ce7ff",color:"#071638",fontWeight:800,fontSize:15}}>{busy?"Creating artwork…":"Generate and upload artwork"}</button>
   <p role="status" aria-live="polite" style={{color:"#d0ddf6",lineHeight:1.55,marginBottom:0}}>{message}</p>
  </section>
  {pngUrl&&<section style={{marginTop:24,padding:18,borderRadius:18,border:"1px solid #34517f",background:"rgba(12,28,61,.75)"}}>
   <h2>Artwork ready</h2>
   <img src={pngUrl} alt="VANTORA campaign artwork" style={{display:"block",width:"100%",maxWidth:430,margin:"16px auto",borderRadius:12}}/>
   <p style={{fontSize:12,overflowWrap:"anywhere",color:"#a9c6ff"}}>{pngUrl}</p>
   <button onClick={()=>navigator.clipboard.writeText(pngUrl)} style={{padding:"11px 15px",borderRadius:9,border:"1px solid #5277b8",background:"#17366f",color:"#fff",fontWeight:700}}>Copy PNG URL</button>
   <p style={{fontSize:12,color:"#8fa8d4",overflowWrap:"anywhere"}}>Vector source: {svgUrl}</p>
  </section>}
 </div>;
}
