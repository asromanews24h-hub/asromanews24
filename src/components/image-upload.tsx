"use client";
import { useState } from "react";
export function ImageUpload(){
 const [url,setUrl]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function upload(file?:File){if(!file)return;setBusy(true);setError("");const body=new FormData();body.set("file",file);const res=await fetch("/api/staff/upload",{method:"POST",body});const json=await res.json();setBusy(false);if(!res.ok){setError(json.error??"Caricamento non riuscito");return;}setUrl(json.url);}
 return <div className="space-y-2"><input type="hidden" name="cover_image" value={url}/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>upload(e.target.files?.[0])} className="w-full rounded-lg border p-3"/>{busy&&<p className="text-xs text-gray-500">Caricamento immagine...</p>}{error&&<p className="text-xs text-red-700">{error}</p>}{url&&<><img src={url} alt="Anteprima copertina" className="max-h-48 rounded-lg object-cover"/><p className="text-xs font-semibold text-green-700">Immagine caricata su Supabase Storage</p></>}</div>;
}
