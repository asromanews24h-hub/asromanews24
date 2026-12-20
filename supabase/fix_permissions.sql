-- Romanews24: correzione permessi Supabase senza cancellare dati.
-- Eseguire da Supabase > SQL Editor.
-- NON esegue DROP TABLE, TRUNCATE o reset del database.

grant usage on schema public to anon, authenticated;

-- Concede i permessi solo alle tabelle che esistono gia' nel progetto.
-- Questo rende la correzione compatibile anche con installazioni precedenti
-- che potrebbero non avere ancora tutte le tabelle dell'ultima versione.
do $$
declare
  t text;
  public_read_tables text[] := array[
    'categories', 'tags', 'posts', 'post_tags',
    'daily_newspapers', 'post_reactions', 'comments', 'site_settings'
  ];
  staff_tables text[] := array[
    'profiles', 'categories', 'tags', 'posts', 'post_tags',
    'daily_newspapers', 'post_views', 'post_reactions',
    'comments', 'site_settings'
  ];
begin
  foreach t in array public_read_tables loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select on table public.%I to anon, authenticated', t);
    end if;
  end loop;

  foreach t in array staff_tables loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    end if;
  end loop;

  if to_regclass('public.comments') is not null then
    execute 'grant insert on table public.comments to anon, authenticated';
  end if;
end $$;

-- Le policy RLS gia' configurate restano attive e continuano a limitare
-- le righe accessibili. I GRANT non disattivano e non aggirano RLS.

-- Concede EXECUTE solo se le funzioni RPC sono gia' presenti.
do $$
begin
  if to_regprocedure('public.track_view(uuid)') is not null then
    grant execute on function public.track_view(uuid) to anon, authenticated;
  end if;
  if to_regprocedure('public.react(uuid,text)') is not null then
    grant execute on function public.react(uuid, text) to anon, authenticated;
  end if;
end $$;
