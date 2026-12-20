import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const runtime = "nodejs";
export async function POST(request:Request) {
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Non autorizzato"},{status:401});
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).single();
  if(!profile || !["admin","editor"].includes(profile.role))return NextResponse.json({error:"Permessi insufficienti"},{status:403});
  const form=await request.formData();const file=form.get("file");
  if(!(file instanceof File))return NextResponse.json({error:"File mancante"},{status:400});
  const allowed=["image/jpeg","image/png","image/webp","image/avif"];
  if(!allowed.includes(file.type))return NextResponse.json({error:"Formato non supportato"},{status:415});
  if(file.size>8*1024*1024)return NextResponse.json({error:"Dimensione massima 8 MB"},{status:413});
  const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"} as Record<string,string>)[file.type];
  const path=`${user.id}/${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from("romanews-media").upload(path,file,{contentType:file.type,upsert:false});
  if(error)return NextResponse.json({error:error.message},{status:500});
  const {data}=supabase.storage.from("romanews-media").getPublicUrl(path);
  return NextResponse.json({url:data.publicUrl,path});
}
