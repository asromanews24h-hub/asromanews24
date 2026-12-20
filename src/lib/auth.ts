import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function requireStaff(allowed: ("admin" | "editor")[] = ["admin", "editor"]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/staff/login");
  const { data: profile } = await supabase.from("profiles").select("role, display_name").eq("id", user.id).single();
  if (!profile || !allowed.includes(profile.role)) redirect("/");
  return { supabase, user, profile };
}
