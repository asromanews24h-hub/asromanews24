import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { signOut } from "./actions";
export default async function StaffDashboard(){
 const {supabase,profile}=await requireStaff();
 const [{count:posts},{count:drafts},{data:recent}]=await Promise.all([
  supabase.from("posts").select("*",{count:"exact",head:true}),
  supabase.from("posts").select("*",{count:"exact",head:true}).eq("status","draft"),
  supabase.from("posts").select("id,title,status,created_at").order("created_at",{ascending:false}).limit(8)
 ]);
 return <main className="min-h-screen bg-[#f7f3ed]"><header className="masthead"><div className="container flex items-center justify-between py-5"><Link href="/" className="display text-2xl">ROMA<span className="text-roma-gold">NEWS</span>24</Link><form action={signOut}><button className="rounded-full border border-white/30 px-4 py-2 text-xs font-bold">Esci</button></form></div><div className="goldline"/></header><div className="container py-10"><p className="eyebrow">Pannello redazione · {profile.role}</p><h1 className="display mt-2 text-5xl text-roma-deep">CIAO, {profile.display_name??"REDAZIONE"}</h1><div className="mt-8 grid gap-4 sm:grid-cols-3"><Stat label="Articoli totali" value={posts??0}/><Stat label="Bozze" value={drafts??0}/><Stat label="Il tuo ruolo" value={profile.role}/></div><div className="mt-9 flex flex-wrap items-center justify-between gap-4"><h2 className="display text-3xl text-roma-deep">ULTIMI ARTICOLI</h2><Link href="/staff/nuovo" className="rounded-full bg-roma-wine px-5 py-3 text-xs font-black uppercase tracking-widest text-white">+ Nuova notizia</Link></div><div className="mt-4 overflow-hidden rounded-2xl border bg-white">{(recent??[]).map((p:any)=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b p-4 last:border-0"><span className="font-bold">{p.title}</span><span className="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-black uppercase">{p.status}</span></div>)}</div><div className="mt-8 flex flex-wrap gap-3"><Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href="/staff/nuovo">Scrivi articolo</Link><Link className="rounded-xl border bg-white px-4 py-3 text-sm font-bold" href="/giornale">Visualizza giornale</Link></div></div></main>;
}
function Stat({label,value}:{label:string;value:string|number}){return <div className="rounded-2xl border border-[#eadfd5] bg-white p-5"><p className="text-xs font-bold uppercase tracking-widest text-gray-400">{label}</p><p className="display mt-2 text-4xl text-roma-wine">{value}</p></div>}
