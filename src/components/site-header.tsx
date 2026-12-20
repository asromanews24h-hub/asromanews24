import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";
export function SiteHeader() {
  return <header className="masthead sticky top-0 z-40 shadow-lg">
    <div className="container flex min-h-[76px] items-center gap-6">
      <Link href="/" className="display text-[30px] font-bold leading-none tracking-tight">ROMA<span className="text-roma-gold">NEWS</span><span className="text-white">24</span></Link>
      <nav className="hidden flex-1 items-center gap-6 text-xs font-extrabold uppercase tracking-[.13em] text-white/80 md:flex">
        <Link className="hover:text-roma-gold" href="/">Home</Link><Link className="hover:text-roma-gold" href="/categoria/calciomercato">Calciomercato</Link><Link className="hover:text-roma-gold" href="/categoria/partite">Partite</Link><Link className="hover:text-roma-gold" href="/giornale">Giornale</Link>
      </nav>
      <Link href="/ricerca" aria-label="Cerca" className="ml-auto rounded-full border border-white/20 p-2.5 hover:border-roma-gold hover:text-roma-gold"><Search size={18}/></Link>
      <Link href="/staff/login" className="flex items-center gap-2 rounded-full border border-roma-gold/60 bg-white/5 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider hover:bg-roma-gold hover:text-roma-deep"><ShieldCheck size={15}/> <span className="hidden sm:inline">Area staff</span></Link>
    </div><div className="goldline"/>
  </header>;
}
