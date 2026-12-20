import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function GET(request:Request){
 if(request.headers.get("authorization")!==`Bearer ${process.env.CRON_SECRET}`)return NextResponse.json({error:"Unauthorized"},{status:401});
 const admin=createAdminClient();const now=new Date().toISOString();
 const {data,error}=await admin.from("posts").update({status:"published",updated_at:now}).eq("status","scheduled").lte("published_at",now).select("id,slug");
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({published:data?.length??0});
}
