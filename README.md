# Romanews24 — Next.js + Supabase

Portale editoriale indipendente dedicato all'AS Roma. Stack: Next.js 15 App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres/Storage e Vercel Cron.

## Struttura

```text
src/
  app/
    (public)/                 # home, categorie, articoli, giornale, pagine statiche
    staff/                    # login, dashboard, creazione articoli
    api/cron/                 # generazione giornale e pubblicazione programmata
    layout.tsx, globals.css, robots.ts, sitemap.ts
  components/                 # header, footer, card, condivisione
  lib/supabase/               # client browser/server e service role server-only
  lib/                        # auth, types, utils
supabase/
  schema.sql                  # tabelle, indici, funzioni, RLS, Storage
  seed.sql
vercel.json
```

## Setup locale

1. Installa Node.js 20.10+ e crea un progetto Supabase.
2. In Supabase SQL Editor esegui `supabase/schema.sql` su un progetto nuovo.
3. Per un DB Romanews24 già esistente: fai prima un backup; confronta lo schema con le tabelle esistenti e applica le sole parti mancanti. Non eseguire un reset. Lo script usa `create table if not exists`, ma non modifica automaticamente colonne legacy con tipi incompatibili.
4. Crea un utente in Supabase Authentication > Users. Il trigger crea il profilo con ruolo `editor`.
5. Promuovi il primo amministratore da SQL, sostituendo l'UUID con quello dell'utente verificato:

```sql
update public.profiles set role='admin' where id='UUID-UTENTE';
```

6. Copia `.env.example` in `.env.local` e inserisci URL e anon key. La `SUPABASE_SERVICE_ROLE_KEY` deve restare esclusivamente server-side.
7. Installa e avvia:

```bash
npm install
npm run dev
```

## Variabili d'ambiente

| Variabile | Dove | Descrizione |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Vercel + locale | URL canonico del sito |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + locale | URL progetto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + locale | Chiave pubblica anon |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo server Vercel | Bypass RLS per cron; mai nel browser |
| `CRON_SECRET` | Vercel | Segreto lungo per proteggere cron |
| `AUTO_PUBLISH_NEWSPAPER` | Vercel | `false` consigliato: crea bozze da approvare |

## Deploy Vercel

1. Pubblica il repository su GitHub.
2. Importa il repository in Vercel, framework Next.js.
3. Inserisci tutte le variabili d'ambiente per Production, Preview e Development (usa progetti/chiavi separate se necessario).
4. Deploy. Verifica dominio e `NEXT_PUBLIC_SITE_URL`.
5. I cron in `vercel.json` sono pianificati secondo UTC: `0 5 * * *` corrisponde alle 06:00 in Italia in inverno e alle 07:00 in estate. Per pubblicazione alle 07:00 locali tutto l'anno, usare due schedule stagionali o un cron ogni ora che controlli l'ora Europe/Rome.
6. Vercel Cron invia `Authorization: Bearer <CRON_SECRET>`; verificare il piano Vercel e la disponibilità dei cron.
7. Verifica `/api/cron/newspaper` e `/api/cron/publish-scheduled` con chiamata autorizzata.

## Giornale automatico

Il cron seleziona gli articoli pubblicati nelle ultime 24 ore, dà priorità alle breaking news e crea/aggiorna l'edizione del giorno. Per impostazione predefinita crea una **bozza**: la redazione deve controllarla e pubblicarla. È possibile attivare `AUTO_PUBLISH_NEWSPAPER=true` solo dopo aver verificato il flusso editoriale. Non è integrato un modello AI né viene copiato testo da fonti esterne.

Prompt editoriale suggerito (uso manuale, con contenuti interni):
> Agisci come caporedattore di Romanews24. Usa esclusivamente gli articoli forniti. Crea titolo, sottotitolo, apertura e ordine delle notizie per l'edizione del giorno. Non aggiungere fatti, risultati, citazioni o indiscrezioni non presenti nei testi. Segnala le informazioni mancanti e mantieni tono giornalistico italiano.

## Fonti esterne

`news_suggestions` è predisposta per una coda di suggerimenti. Integrare feed RSS o API autorizzate, salvando URL, titolo e metadati; non ripubblicare articoli o immagini senza licenza/permesso. La pubblicazione resta manuale.

## Sicurezza e checklist prima della produzione

- Configurare redirect URL e Site URL in Supabase Auth.
- Abilitare MFA per gli admin e limitare la creazione utenti.
- La registrazione pubblica non è esposta: creare utenti dallo staff Supabase e promuovere i ruoli manualmente.
- La service role key non deve mai comparire in variabili `NEXT_PUBLIC_*`.
- Aggiungere rate limiting/WAF a commenti, reactions e view endpoint, CAPTCHA dove necessario.
- La funzione `track_post_view` attuale è best-effort e non deduplica i visitatori: aggiungere hashing server-side e rate limit per statistiche affidabili.
- Configurare backup Supabase, log/alert, monitoraggio errori e test di restore.
- Completare Privacy/Cookie Policy con titolare, trattamenti, cookie effettivi e banner consenso. Le pagine presenti sono segnaposto, non testi legali.
- Aggiungere editor rich-text sicuro (Tiptap/Lexical), upload UI Storage, anteprima, gestione gallery, moderazione commenti, modifica/cancellazione articoli e gestione giornale prima del go-live.
- Aggiungere test unitari/E2E e verificare accessibilità, performance e SEO con Lighthouse.

## Funzionalità incluse in questo starter

- Homepage e card editoriali responsive; pagina articolo con metadata Open Graph; categorie, ricerca full-text e giornale.
- Login Supabase, dashboard staff e creazione articolo base.
- Ruoli admin/editor via profilo e RLS.
- Cron per pubblicazione programmata e generazione bozza del giornale.
- Sitemap, robots e pagine statiche iniziali.

Questo repository è una base applicativa concreta, non una certificazione di produzione: prima di un lancio pubblico vanno completati i punti della checklist e collaudati schema/RLS sul progetto Supabase effettivo.

## Upload media
Il form `/staff/nuovo` carica la copertina nel bucket `romanews-media` tramite `/api/staff/upload`. Il server verifica sessione, ruolo, MIME type e limite 8 MB; le policy Storage RLS sono definite nello schema SQL.

## Nota funzionalità ancora da completare
Il repository include una base funzionante per home, categorie, ricerca, articoli, login, dashboard, creazione articoli, upload copertina e cron. Non include ancora workflow UI completo di modifica/eliminazione, editor visuale rich-text, riordino gallery, moderazione commenti/reazioni, anteprima visuale draft, UI di editing giornale, importer RSS/scraper, push notification, rate limiting distribuito o suite E2E. Questi elementi richiedono implementazione e collaudo prima di definirlo production-ready.
