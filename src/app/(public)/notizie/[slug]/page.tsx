import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, absoluteUrl } from "@/lib/utils";
import { ShareBar } from "@/components/share-bar";
export const revalidate = 60;
type Props = { params: Promise<{slug:string}> };
async function getPost(slug:string) {
 const supabase=await createClient();
 const {data}=await supabase.from("posts").select("*,category:categories(name,slug)").eq("slug",slug).eq("status","published").single();
 return data;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params; const post=await getPost(slug); if(!post)return {title:"Notizia non trovata"};
 return {title:post.title,description:post.excerpt??undefined,openGraph:{title:post.title,description:post.excerpt??undefined,images:post.cover_image?[post.cover_image]:[],url:absoluteUrl(`/notizie/${slug}`),type:"article"},twitter:{card:"summary_large_image"}};
}
export default async function ArticlePage({params}:Props){
 const {slug}=await params; const post=await getPost(slug); if(!post)notFound();
 const supabase=await createClient();
 // Best-effort RPC: tracking failures must never block article rendering.
 void supabase.rpc("track_post_view",{post_uuid:post.id});
 const {data:related}=await supabase.from("posts").select("id,title,slug").eq("status","published").eq("category_id",post.category_id).neq("id",post.id).limit(3);
 return <article className="mx-auto max-w-4xl animate-rise">
  <Link href="/" className="text-xs font-bold uppercase tracking-widest text-roma-wine">← Torna alle notizie</Link>
  <div className="mt-6"><span className="eyebrow">{post.category?.name??"AS Roma"} · {formatDate(post.published_at??post.created_at)}</span><h1 className="display mt-3 text-4xl leading-[1.05] text-roma-deep md:text-6xl">{post.title}</h1>{post.excerpt&&<p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">{post.excerpt}</p>}</div>
  {post.cover_image&&<div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl bg-roma-deep"><Image src={post.cover_image} alt={post.title} fill priority sizes="100vw" className="object-cover"/></div>}
  <div className="mt-6 flex items-center justify-between border-y border-[#e6ddd4] py-4"><span className="text-xs font-bold text-gray-500">Redazione Romanews24</span><ShareBar title={post.title}/></div>
  <div className="prose-roma mt-9 whitespace-pre-wrap text-[#30282a]">{post.content}</div>
  {related?.length ? <section className="mt-14 border-t border-[#e6ddd4] pt-8"><h2 className="display text-3xl text-roma-deep">POTREBBE INTERESSARTI</h2><ul className="mt-4 grid gap-3 md:grid-cols-3">{related.map(p=><li key={p.id} className="rounded-xl bg-white p-4 font-bold text-roma-wine hover:text-[#a67a22]"><Link href={`/notizie/${p.slug}`}>{p.title} →</Link></li>)}</ul></section>:null}
 </article>;
}
