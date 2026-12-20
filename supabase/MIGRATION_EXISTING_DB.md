# Migrazione da Romanews24 esistente

Non lanciare schema.sql alla cieca sul database storico. Lo script crea oggetti mancanti ma non risolve in automatico differenze tra colonne, enum e policy legacy. Procedura sicura:

1. Esporta un backup completo da Supabase (database + Storage) e verifica il restore.
2. Confronta `information_schema.columns`, enum e policy esistenti con `schema.sql`.
3. Esegui prima solo le istruzioni `create table if not exists` per le tabelle nuove, e aggiungi colonne mancanti con `alter table ... add column if not exists`.
4. Se la vecchia tabella `posts` usa campi con nomi o tipi diversi, crea una migrazione esplicita con `ALTER TABLE` e backfill, senza rinominare/eliminare dati.
5. Le policy con nomi diversi non vengono rimosse da questo script; esaminale per evitare policy permissive sovrapposte. RLS applica OR tra policy permissive.
6. Testa con un utente anonimo, un editor e un admin prima di puntare il dominio live.

Lo schema in `schema.sql` è il baseline target. Non è una migrazione universale automatica per ogni versione legacy.
