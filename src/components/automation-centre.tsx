"use client";
import {useMemo,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Workflow={id:string;workflow_type:"follow_up"|"weekly_review";cadence:"once"|"weekly";title:string;details:string;next_run_at:string;is_active:boolean;last_run_at:string|null};
type Notice={id:string;title:string;message:string;scheduled_for:string;read_at:string|null;created_at:string};
export function AutomationCentre({businessId,ownerId,initialWorkflows,initialNotifications}:{businessId:string;ownerId:string;initialWorkflows:Workflow[];initialNotifications:Notice[]}){
 const [items,setItems]=useState(initialWorkflows);
 const [notices,setNotices]=useState(initialNotifications);
 const [kind,setKind]=useState<"follow_up"|"weekly_review">("follow_up");
 const [title,setTitle]=useState("");
 const [details,setDetails]=useState("");
 const [when,setWhen]=useState("");
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const supabase=useMemo(()=>createClient(),[]);
 async function create(e:React.FormEvent){
  e.preventDefault();setError("");setNotice("");
  if(title.trim().length<3){setError("Give this workflow a clear title.");return;}
  if(kind==="follow_up"&&!when){setError("Choose when the reminder should run.");return;}
  const next=kind==="weekly_review"?new Date(Date.now()+7*24*60*60*1000):new Date(when);
  if(Number.isNaN(next.getTime())||next.getTime()<=Date.now()){setError("Choose a future date and time.");return;}
  setBusy("create");
  const row={business_id:businessId,owner_id:ownerId,workflow_type:kind,cadence:kind==="weekly_review"?"weekly":"once",title:title.trim(),details:details.trim(),next_run_at:next.toISOString(),is_active:true};
  const {data,error}=await supabase.from("automation_workflows").insert(row).select("id,workflow_type,cadence,title,details,next_run_at,is_active,last_run_at").single();
  setBusy("");
  if(error||!data){setError("The workflow could not be saved. Please try again.");return;}
  setItems(current=>[data,...current]);setTitle("");setDetails("");setWhen("");
  setNotice("Workflow saved. ChannelGuard will create an in-app reminder when it is due.");
 }
 async function toggle(item:Workflow){
  setBusy(item.id);setError("");const {error}=await supabase.from("automation_workflows").update({is_active:!item.is_active}).eq("id",item.id).eq("business_id",businessId);setBusy("");
  if(error){setError("Could not update this workflow.");return;}
  setItems(current=>current.map(x=>x.id===item.id?{...x,is_active:!x.is_active}:x));
 }
 async function markRead(item:Notice){
  setBusy(item.id);const {error}=await supabase.from("automation_notifications").update({read_at:new Date().toISOString()}).eq("id",item.id).is("read_at",null);setBusy("");
  if(error){setError("Could not mark this reminder as read.");return;}
  setNotices(current=>current.map(x=>x.id===item.id?{...x,read_at:new Date().toISOString()}:x));
 }
 const unread=notices.filter(x=>!x.read_at).length;
 return <div className="cg-brain-stack">
  <section className="cg-coming-panel cg-brain-panel">
   <div className="cg-overline">01 · CREATE A WORKFLOW</div><h2>Turn recurring tasks into reminders</h2>
   <p>These workflows create private in-app reminders. They do not send messages to customers, spend money or change your store.</p>
   <form className="cg-brain-form" onSubmit={e=>void create(e)}>
    <div className="auth-field"><label>Workflow type</label><select className="auth-input" value={kind} onChange={e=>setKind(e.target.value as "follow_up"|"weekly_review")}><option value="follow_up">Follow-up reminder</option><option value="weekly_review">Weekly business review</option></select></div>
    <div className="auth-field"><label>Workflow name</label><input className="auth-input" value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder={kind==="weekly_review"?"Weekly growth review":"Follow up with a customer"}/></div>
    <div className="auth-field"><label>Notes / what to review</label><textarea className="auth-input auth-textarea" rows={3} value={details} onChange={e=>setDetails(e.target.value)} maxLength={1000} placeholder="Add context for the reminder."/></div>
    {kind==="follow_up"&&<div className="auth-field"><label>Reminder date and time</label><input className="auth-input" type="datetime-local" min={new Date(Date.now()+60000).toISOString().slice(0,16)} value={when} onChange={e=>setWhen(e.target.value)} required/> </div>}
    {kind==="weekly_review"&&<p className="cg-brain-hint">Runs every seven days, starting one week after you create it.</p>}
    <button className="auth-submit" type="submit" disabled={busy==="create"}>{busy==="create"?"Saving workflow…":"Save workflow"}</button>
   </form>
  </section>
  <section className="cg-coming-panel cg-brain-panel">
   <div className="cg-overline">02 · YOUR WORKFLOWS</div><h2>Active and paused workflows</h2>
   {items.length===0?<p className="cg-brain-empty">No workflows yet. Create a reminder above.</p>:items.map(item=><article className="cg-brain-item" key={item.id}><div><b>{item.title}</b><span>{item.workflow_type==="weekly_review"?"WEEKLY BUSINESS REVIEW":"FOLLOW-UP"} · {item.is_active?"ACTIVE":"PAUSED"}</span><p>{item.details||"No additional notes."}</p><small>Next run: {item.is_active?new Date(item.next_run_at).toLocaleString():"Paused"}{item.last_run_at?" · Last run: "+new Date(item.last_run_at).toLocaleString():""}</small></div><button type="button" className="cg-brain-text-button" disabled={busy===item.id} onClick={()=>void toggle(item)}>{item.is_active?"Pause":"Resume"}</button></article>)}
  </section>
  <section className="cg-coming-panel cg-brain-panel">
   <div className="cg-overline">03 · REMINDER INBOX</div><h2>Scheduled reminders {unread>0?"· "+unread+" unread":""}</h2>
   {notices.length===0?<p className="cg-brain-empty">Your reminders will appear here when their scheduled time arrives.</p>:notices.map(item=><article className="cg-brain-item" key={item.id}><div><b>{item.title}</b><span>{new Date(item.created_at).toLocaleString()} · {item.read_at?"READ":"NEW"}</span><p>{item.message}</p></div>{!item.read_at&&<button type="button" className="cg-brain-text-button" disabled={busy===item.id} onClick={()=>void markRead(item)}>Mark read</button>}</article>)}
  </section>
  {notice&&<p className="cg-brain-notice" role="status">{notice}</p>}{error&&<p className="auth-message" role="alert">{error}</p>}
 </div>;
}
