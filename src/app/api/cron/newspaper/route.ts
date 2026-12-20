import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
/**
 * Vercel Cron endpoint. Generates a DRAFT newspaper from the last 24h.
 * Staff can review/edit it; set AUTO_PUBLISH_NEWSPAPER=true only after
 * editorial approval of the automation policy.
 */
export async function GET(request:Request){
 const auth=request.headers.get("authorization");
 if(auth!==`Bearer ${process.env.CRON_SECRET}`)return NextResponse.json({error:"Unauthorized"},{status:401});
 const admin=createAdminClient();
 const now=new Date();const since=new Date(now.getTime()-24*60*60*1000).toISOString();
 const {data:posts,error}=await admin.from("posts").select("id,title,excerpt,published_at,is_breaking").eq("status","published").gte("published_at",since).lte("published_at",now.toISOString()).order("is_breaking",{ascending:false}).order("published_at",{ascending:false}).limit(12);
 if(error)return NextResponse.json({error:error.message},{status:500});
 if(!posts?.length)return NextResponse.json({message:"Nessun articolo nelle ultime 24 ore",created:false});
 const editionDate=now.toLocaleDateString("en-CA",{timeZone:"Europe/Rome"});
 const {data:paper,error:paperError}=await admin.from("daily_newspapers").upsert({
   edition_date:editionDate,title:"Il Giornale Giallorosso",subtitle:"Le notizie più importanti delle ultime 24 ore",status:process.env.AUTO_PUBLISH_NEWSPAPER==="true"?"published":"draft",generated_at:now.toISOString(),published_at:process.env.AUTO_PUBLISH_NEWSPAPER==="true"?now.toISOString():null
 },{onConflict:"edition_date"}).select("id").single();
 if(paperError||!paper)return NextResponse.json({error:paperError?.message??"Creazione edizione fallita"},{status:500});
 await admin.from("newspaper_posts").delete().eq("newspaper_id",paper.id);
 const rows=posts.map((p,index)=>({newspaper_id:paper.id,post_id:p.id,position:index+1,is_featured:index===0}));
 const {error:linksError}=await admin.from("newspaper_posts").insert(rows);
 if(linksError)return NextResponse.json({error:linksError.message},{status:500});
 return NextResponse.json({created:true,status:process.env.AUTO_PUBLISH_NEWSPAPER==="true"?"published":"draft",edition:editionDate,articles:posts.length});
}
