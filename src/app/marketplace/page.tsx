import Link from "next/link";
import {createClient} from "@/lib/supabase/server";

type PublicListing = {
  id: string;
  business_name: string;
  title: string;
  description: string;
  category: string;
  price: number | null;
  currency: string;
};

export const revalidate = 0;

export default async function MarketplacePage() {
  const supabase = await createClient();
  const {data, error} = await supabase
    .from("marketplace_public_catalog")
    .select("id,business_name,title,description,category,price,currency")
    .order("id", {ascending: false})
    .limit(60);

  const listings = (data || []) as PublicListing[];

  return (
    <main style={{minHeight:"100vh",background:"#090d14",color:"#f4f7fa",padding:"28px 20px 64px"}}>
      <div style={{maxWidth:1080,margin:"0 auto"}}>
        <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,borderBottom:"1px solid rgba(255,255,255,.09)",paddingBottom:20}}>
          <Link href="/" style={{color:"#c5e8d7",fontWeight:800,letterSpacing:".12em",fontSize:13,textDecoration:"none"}}>VANTORA</Link>
          <nav style={{display:"flex",gap:16,alignItems:"center"}}>
            <Link href="/login" style={{color:"#aab7c6",fontSize:12,textDecoration:"none"}}>Log in</Link>
            <Link href="/signup" style={{color:"#10221b",background:"#b9e8d2",padding:"10px 14px",borderRadius:8,fontSize:12,fontWeight:700,textDecoration:"none"}}>Join VANTORA</Link>
          </nav>
        </header>
        <section style={{padding:"58px 0 34px"}}>
          <p style={{color:"#92bfae",fontSize:10,fontWeight:800,letterSpacing:".16em"}}>VANTORA CUSTOMER NETWORK</p>
          <h1 style={{fontSize:"clamp(34px,6vw,54px)",lineHeight:1.05,letterSpacing:"-.055em",maxWidth:720,margin:"14px 0"}}>Discover products and services from businesses.</h1>
          <p style={{color:"#98a6b6",fontSize:14,lineHeight:1.8,maxWidth:650}}>Explore offers that businesses have chosen to publish. Contact a seller through VANTORA by creating a free account.</p>
        </section>
        {error ? <p role="alert" style={{color:"#f0b5a9"}}>The catalogue is temporarily unavailable. Please try again shortly.</p> : listings.length === 0 ? (
          <section style={{border:"1px solid rgba(255,255,255,.1)",borderRadius:14,background:"#0e151f",padding:28,maxWidth:760}}>
            <p style={{color:"#a9d9c1",fontSize:10,fontWeight:800,letterSpacing:".14em"}}>THE DIRECTORY IS OPENING</p>
            <h2 style={{fontSize:24,margin:"12px 0 8px"}}>No public offers have been published yet.</h2>
            <p style={{color:"#98a6b6",fontSize:13,lineHeight:1.7}}>Businesses can join VANTORA, add their products or services, and choose which offers to make discoverable here.</p>
            <Link href="/signup" style={{display:"inline-block",marginTop:12,color:"#10221b",background:"#b9e8d2",padding:"11px 15px",borderRadius:8,fontSize:12,fontWeight:750,textDecoration:"none"}}>List your business</Link>
          </section>
        ) : (
          <section aria-label="Published offers" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:14}}>
            {listings.map(item=><article key={item.id} style={{border:"1px solid rgba(255,255,255,.1)",borderRadius:13,background:"#0e151f",padding:20,display:"flex",flexDirection:"column",gap:10}}>
              <p style={{color:"#9ccbb5",fontSize:9,fontWeight:800,letterSpacing:".12em",margin:0}}>{item.category}</p>
              <h2 style={{fontSize:19,margin:0}}>{item.title}</h2>
              <p style={{color:"#a0adbc",fontSize:12,lineHeight:1.7,margin:0,whiteSpace:"pre-wrap"}}>{item.description}</p>
              <div style={{marginTop:"auto",paddingTop:12,borderTop:"1px solid rgba(255,255,255,.08)"}}>
                <p style={{color:"#e2eee8",fontSize:12,fontWeight:700}}>{item.price===null?"Contact for price":item.currency+" "+Number(item.price).toLocaleString()}</p>
                <p style={{color:"#78899b",fontSize:10}}>Offered by {item.business_name}</p>
                <Link href="/signup" style={{display:"inline-block",marginTop:8,color:"#b9e8d2",fontSize:11,fontWeight:700,textDecoration:"none"}}>Create account to enquire ↗</Link>
              </div>
            </article>)}
          </section>
        )}
        <footer style={{marginTop:64,paddingTop:18,borderTop:"1px solid rgba(255,255,255,.08)",color:"#687789",fontSize:10,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
          <span>© {new Date().getFullYear()} VANTORA</span>
          <Link href="/" style={{color:"#92a294",textDecoration:"none"}}>Back to home</Link>
        </footer>
      </div>
    </main>
  );
}
