"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
const PostInput=z.object({title:z.string().min(5).max(180),excerpt:z.string().max(400).optional(),content:z.string().min(20),category_id:z.string().uuid().optional(),status:z.enum(["draft","published","scheduled"]),published_at:z.string().optional(),cover_image:z.string().url().optional()});
function slugify(s:string){return s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"").slice(0,170);}
export async function savePost(formData:FormData){
 const {supabase,user}=await requireStaff();
 const parsed=PostInput.safeParse(Object.fromEntries(formData));
 if(!parsed.success) throw new Error("Dati articolo non validi.");
 const v=parsed.data;const slug=slugify(v.title)+"-"+Date.now().toString(36);
 const {error}=await supabase.from("posts").insert({title:v.title,slug,excerpt:v.excerpt??null,content:v.content,category_id:v.category_id??null,status:v.status,published_at:v.status==="published"?(v.published_at||new Date().toISOString()):v.published_at??null,cover_image:v.cover_image??null,author_id:user.id});
 if(error)throw new Error(error.message);
 revalidatePath("/");revalidatePath("/staff");redirect("/staff?created=1");
}
export async function signOut(){
 const {supabase}=await requireStaff();await supabase.auth.signOut();redirect("/staff/login");
}
