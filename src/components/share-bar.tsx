"use client";
import { useState } from "react";
import { Copy, Send } from "lucide-react";
export function ShareBar({title}:{title:string}){
 const [copied,setCopied]=useState(false);
 async function copy(){await navigator.clipboard.writeText(window.location.href);setCopied(true);setTimeout(()=>setCopied(false),1800);}
 const url=typeof window!=="undefined"?window.location.href:"";
 const enc=encodeURIComponent;
 return <div className="flex items-center gap-2 text-xs"><button onClick={copy} className="flex items-center gap-1 rounded-full border px-3 py-2 font-bold hover:border-roma-gold"><Copy size={13}/>{copied?"Copiato":"Copia link"}</button><a className="rounded-full bg-[#25D366] px-3 py-2 font-bold text-white" href={`https://wa.me/?text=${enc(title+" "+url)}`} target="_blank" rel="noreferrer">WhatsApp</a><a className="rounded-full bg-[#229ED9] px-3 py-2 font-bold text-white" href={`https://t.me/share/url?url=${enc(url)}&text=${enc(title)}`} target="_blank" rel="noreferrer"><Send size={13}/></a></div>;
}
