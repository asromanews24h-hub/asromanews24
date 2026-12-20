import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PostCard } from "@/components/post-card";
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params; const supabase=await createClient();
 const {data:cat}=await supabase.from("categories").select("*").eq("slug",slug).single(); if(!cat)notFound();
 const {data:posts}=await supabase.from("posts").select("*,category:categories(id,name,slug,color)").eq("category_id",cat.id).eq("status","published").order("published_at",{ascending:false}).limit(30);
 return <><span className="eyebrow">Archivio Romanews24</span><h1 className="display mb-7 mt-2 text-5xl text-roma-deep">{cat.name}</h1><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{(posts??[]).map((p:any)=><PostCard key={p.id} post={p}/>)}</div></>;
}
