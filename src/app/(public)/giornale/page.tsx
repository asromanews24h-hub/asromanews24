import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export const revalidate=300;
export const metadata={title:"Il Giornale del Giorno"};
export default async function NewspaperPage(){
 const supabase=await createClient();
 const {data:paper}=await supabase.from("daily_newspapers").select("*,newspaper_posts(position,post:posts(id,title,slug,excerpt,cover_image,category:categories(name)))").eq("status","published").order("edition_date",{ascending:false}).limit(1).maybeSingle();
 return <div className="mx-auto max-w-5xl animate-rise">
  <div className="border-y-4 border-roma-deep py-5 text-center"><div className="eyebrow">L'edizione quotidiana giallorossa</div><h1 className="display mt-2 text-5xl text-roma-deep md:text-7xl">IL ROMANISTA<br/><span className="text-roma-wine">DI ROMANEWS24</span></h1><p className="mt-2 text-xs font-bold uppercase tracking-[.25em] text-gray-500">{paper?.edition_date??"Edizione in preparazione"}</p></div>
  {paper?<><h2 className="display mt-8 text-center text-3xl text-roma-deep">{paper.title}</h2>{paper.subtitle&&<p className="mt-2 text-center text-gray-600">{paper.subtitle}</p>}<div className="mt-8 grid gap-5 md:grid-cols-2">{(paper.newspaper_posts??[]).sort((a:any,b:any)=>a.position-b.position).map((item:any)=><article key={item.post.id} className="border-t-2 border-roma-gold py-4"><span className="eyebrow">{item.post.category?.name??"Roma"}</span><h3 className="display mt-2 text-2xl text-roma-deep"><Link href={`/notizie/${item.post.slug}`}>{item.post.title}</Link></h3><p className="mt-2 text-sm leading-6 text-gray-600">{item.post.excerpt}</p></article>)}</div></>:<div className="mt-10 rounded-2xl bg-white p-10 text-center text-gray-500">La prossima edizione del giornale sarà pubblicata alle 07:00.</div>}
 </div>;
}
