import { createClient } from "@/lib/supabase/server";
import { PostCard } from "@/components/post-card";
export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string}>}){
 const {q=""}=await searchParams; const supabase=await createClient();
 const {data}=q?await supabase.from("posts").select("*,category:categories(id,name,slug,color)").eq("status","published").textSearch("search_vector",q,{type:"websearch",config:"italian"}).limit(30):{data:[]};
 return <><h1 className="display text-4xl text-roma-deep">CERCA NELLE NOTIZIE</h1><form className="my-6 flex gap-2"><input name="q" defaultValue={q} placeholder="Cerca una notizia..." className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"/><button className="rounded-xl bg-roma-wine px-6 font-bold text-white">Cerca</button></form>{q&&<p className="mb-5 text-sm text-gray-500">Risultati per: {q}</p>}<div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{(data??[]).map((p:any)=><PostCard key={p.id} post={p}/>)}</div></>;
}
