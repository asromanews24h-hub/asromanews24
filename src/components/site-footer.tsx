import Link from "next/link";
export function SiteFooter() {
  return <footer className="masthead mt-20"><div className="container grid gap-8 py-12 md:grid-cols-[1.4fr_1fr]">
    <div><div className="display text-3xl font-bold">ROMA<span className="text-roma-gold">NEWS</span>24</div><p className="mt-3 max-w-md text-sm leading-6 text-white/65">La passione giallorossa, raccontata ogni giorno. Testata indipendente non ufficiale: marchi e stemmi appartengono ai rispettivi proprietari.</p></div>
    <div className="flex flex-wrap content-start gap-x-6 gap-y-3 text-sm text-white/75"><Link href="/chi-siamo">Chi siamo</Link><Link href="/contatti">Contatti</Link><Link href="/privacy">Privacy</Link><Link href="/cookie">Cookie</Link><a href="https://www.instagram.com/" rel="noopener noreferrer">Instagram</a><a href="https://www.tiktok.com/" rel="noopener noreferrer">TikTok</a><a href="https://x.com/" rel="noopener noreferrer">X</a></div>
  </div><div className="goldline"/><div className="container py-4 text-xs text-white/45">© {new Date().getFullYear()} Romanews24 · Tutti i diritti riservati</div></footer>;
}
