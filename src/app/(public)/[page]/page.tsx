import { notFound } from "next/navigation";
const pages:Record<string,{title:string;body:string}>={
 "chi-siamo":{title:"Chi siamo",body:"Romanews24 è un progetto editoriale indipendente dedicato all'informazione sull'AS Roma. Raccontiamo notizie, partite, mercato e storie giallorosse con passione e attenzione alle fonti."},
 "contatti":{title:"Contatti",body:"Per segnalazioni, collaborazioni e comunicazioni editoriali scrivi alla redazione attraverso i canali social ufficiali di Romanews24."},
 "privacy":{title:"Privacy Policy",body:"Questa pagina deve essere completata con l'identità del titolare, i trattamenti effettivi, le finalità, le basi giuridiche, i tempi di conservazione e i diritti degli interessati prima della messa online."},
 "cookie":{title:"Cookie Policy",body:"Questa pagina deve essere completata dopo aver censito cookie e strumenti di terze parti. Attiva una piattaforma di consenso conforme prima di installare analytics o advertising non essenziali."}
};
export default async function StaticPage({params}:{params:Promise<{page:string}>}){const {page}=await params;const item=pages[page];if(!item)notFound();return <article className="mx-auto max-w-3xl py-8"><span className="eyebrow">Romanews24</span><h1 className="display mt-2 text-5xl text-roma-deep">{item.title}</h1><p className="mt-6 text-base leading-8 text-gray-700">{item.body}</p></article>}
