import Link from "next/link";
import Image from "next/image";
import { Eye, Clock3 } from "lucide-react";
import type { Post } from "@/lib/types";
import { formatDate } from "@/lib/utils";
export function PostCard({ post, featured = false }: { post: Post; featured?: boolean }) {
  return <article className={`card-hover overflow-hidden rounded-2xl border border-[#e9e0d7] bg-white ${featured ? "md:grid md:grid-cols-[1.2fr_1fr]" : ""}`}>
    <Link href={`/notizie/${post.slug}`} className={`relative block bg-roma-deep ${featured ? "min-h-[250px]" : "aspect-[16/10]"}`}>
      {post.cover_image ? <Image src={post.cover_image} alt={post.title} fill sizes={featured ? "(max-width:768px) 100vw, 60vw" : "(max-width:768px) 50vw, 33vw"} className="object-cover transition duration-500 hover:scale-[1.03]"/> : <div className="hero-pattern flex h-full min-h-[200px] items-center justify-center"><span className="display text-5xl text-roma-gold/70">AS ROMA</span></div>}
      {post.is_breaking && <span className="absolute left-4 top-4 rounded bg-roma-gold px-3 py-1 text-[10px] font-black uppercase tracking-widest text-roma-deep">Breaking</span>}
    </Link>
    <div className="p-5 md:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-[#9b741e]"><span>{post.category?.name ?? "Roma"}</span><span className="h-1 w-1 rounded-full bg-roma-gold"/><span>{formatDate(post.published_at ?? post.created_at)}</span></div>
      <Link href={`/notizie/${post.slug}`}><h2 className={`display leading-tight text-roma-deep hover:text-roma-wine ${featured ? "text-3xl md:text-4xl" : "text-xl"}`}>{post.title}</h2></Link>
      {post.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#756b6c]">{post.excerpt}</p>}
      <div className="mt-5 flex items-center gap-4 text-[11px] font-semibold text-[#9b9290]"><span className="flex items-center gap-1"><Eye size={14}/>{post.views_count ?? 0} letture</span><span className="flex items-center gap-1"><Clock3 size={14}/>Romanews24</span></div>
    </div>
  </article>;
}
