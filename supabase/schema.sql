-- =====================================================================
-- Romanews24 - schema Supabase completo (esegui nel SQL Editor)
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- Profili e ruoli ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'editor' check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

-- Crea il profilo automaticamente alla registrazione (ruolo editor).
-- Per promuovere un admin: update profiles set role='admin' where id='...';
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Funzioni di supporto per le policy RLS
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','editor'));
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Categorie e tag ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  color text default '#8E1F2F',
  sort_order int not null default 0
);
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

-- ---------- Notizie ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text not null default '',            -- markdown
  cover_url text,
  gallery text[] not null default '{}',
  category_id uuid references public.categories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','scheduled','published')),
  publish_at timestamptz,                      -- pubblicazione (o programmazione)
  author_id uuid references public.profiles(id) on delete set null,
  is_breaking boolean not null default false,
  views int not null default 0,
  source_url text,
  -- Dati per la card/PDF stile social (vedi src/lib/card):
  -- { "speaker": "Donyell Malen", "label": "Intervista",
  --   "quote": "Oggi mi trovo al *posto giusto*...", "extra": ["seconda slide", ...] }
  card jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('italian', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('italian', coalesce(excerpt,'')), 'B') ||
    setweight(to_tsvector('italian', coalesce(content,'')), 'C')
  ) stored
);
create index posts_publish_idx on public.posts (status, publish_at desc);
create index posts_search_idx on public.posts using gin (search);
create index posts_category_idx on public.posts (category_id);

create table public.post_tags (
  post_id uuid references public.posts(id) on delete cascade,
  tag_id uuid references public.tags(id) on delete cascade,
  primary key (post_id, tag_id)
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

-- ---------- Giornale del Giorno ----------
create table public.daily_newspapers (
  id uuid primary key default gen_random_uuid(),
  edition_date date not null unique,           -- data di uscita (mattina)
  title text not null,
  headline_post_id uuid references public.posts(id) on delete set null,
  -- { "headline": {postId,title,summary}, "featured":[...], "briefs":[...] }
  layout jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft','ready','published')),
  auto_publish boolean not null default true,
  publish_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Visualizzazioni e reazioni ----------
create table public.post_views (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index post_views_post_idx on public.post_views (post_id, created_at desc);

create table public.post_reactions (
  post_id uuid references public.posts(id) on delete cascade,
  emoji text not null check (emoji in ('🔥','❤️','👏','😡','💛')),
  count int not null default 0,
  primary key (post_id, emoji)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 40),
  body text not null check (char_length(body) between 2 and 1000),
  approved boolean not null default false,     -- moderazione
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null
);
insert into public.site_settings (key, value) values
  ('breaking', '{"active": false, "text": "", "href": ""}'),
  ('newspaper', '{"auto_publish": true}');

-- RPC sicure (security definer) per contatori pubblici
create or replace function public.track_view(p_post uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into post_views (post_id) values (p_post);
  update posts set views = views + 1 where id = p_post;
end $$;

create or replace function public.react(p_post uuid, p_emoji text) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  insert into post_reactions (post_id, emoji, count) values (p_post, p_emoji, 1)
  on conflict (post_id, emoji) do update set count = post_reactions.count + 1
  returning count into c;
  return c;
end $$;
grant execute on function public.track_view(uuid) to anon, authenticated;
grant execute on function public.react(uuid, text) to anon, authenticated;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.posts enable row level security;
alter table public.post_tags enable row level security;
alter table public.daily_newspapers enable row level security;
alter table public.post_views enable row level security;
alter table public.post_reactions enable row level security;
alter table public.comments enable row level security;
alter table public.site_settings enable row level security;

-- profiles: ognuno legge il proprio, lo staff legge tutti, solo admin modifica i ruoli
create policy "profiles_read_own_or_staff" on public.profiles for select
  using (id = auth.uid() or public.is_staff());
create policy "profiles_update_own_name" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "profiles_admin_all" on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- categorie / tag: lettura pubblica, scrittura staff
create policy "categories_read" on public.categories for select using (true);
create policy "categories_write" on public.categories for all using (public.is_staff()) with check (public.is_staff());
create policy "tags_read" on public.tags for select using (true);
create policy "tags_write" on public.tags for all using (public.is_staff()) with check (public.is_staff());

-- posts: il pubblico vede solo pubblicate (o programmate già scadute); lo staff vede tutto
create policy "posts_public_read" on public.posts for select
  using (status in ('published','scheduled') and publish_at is not null and publish_at <= now());
create policy "posts_staff_read" on public.posts for select using (public.is_staff());
create policy "posts_staff_insert" on public.posts for insert with check (public.is_staff());
create policy "posts_staff_update" on public.posts for update using (public.is_staff()) with check (public.is_staff());
create policy "posts_admin_delete" on public.posts for delete using (public.is_admin());

create policy "post_tags_read" on public.post_tags for select using (true);
create policy "post_tags_write" on public.post_tags for all using (public.is_staff()) with check (public.is_staff());

-- giornale: pubblico vede solo quelli pubblicati; staff gestisce
create policy "newspapers_public_read" on public.daily_newspapers for select using (status = 'published');
create policy "newspapers_staff_all" on public.daily_newspapers for all using (public.is_staff()) with check (public.is_staff());

-- views: nessun accesso diretto (si usa track_view); statistiche solo staff
create policy "views_staff_read" on public.post_views for select using (public.is_staff());

-- reazioni: lettura pubblica, incremento solo via react()
create policy "reactions_read" on public.post_reactions for select using (true);

-- commenti: il pubblico può inserire (non approvati) e leggere gli approvati; lo staff modera
create policy "comments_public_read" on public.comments for select using (approved = true);
create policy "comments_public_insert" on public.comments for insert with check (approved = false);
create policy "comments_staff_all" on public.comments for all using (public.is_staff()) with check (public.is_staff());

-- impostazioni: lettura pubblica (banner breaking), scrittura staff
create policy "settings_read" on public.site_settings for select using (true);
create policy "settings_write" on public.site_settings for all using (public.is_staff()) with check (public.is_staff());

-- =====================================================================
-- STORAGE: bucket pubblico "media" per immagini
-- =====================================================================
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;

create policy "media_public_read" on storage.objects for select using (bucket_id = 'media');
create policy "media_staff_insert" on storage.objects for insert
  with check (bucket_id = 'media' and public.is_staff());
create policy "media_staff_update" on storage.objects for update
  using (bucket_id = 'media' and public.is_staff());
create policy "media_staff_delete" on storage.objects for delete
  using (bucket_id = 'media' and public.is_staff());


-- =====================================================================

-- =====================================================================
-- PERMESSI SQL (GRANT) - necessari oltre alle policy RLS
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on table
  public.categories, public.tags, public.posts, public.post_tags,
  public.daily_newspapers, public.post_reactions, public.comments,
  public.site_settings
to anon, authenticated;
grant insert on table public.comments to anon, authenticated;
grant select, insert, update, delete on table
  public.profiles, public.categories, public.tags, public.posts,
  public.post_tags, public.daily_newspapers, public.post_views,
  public.post_reactions, public.comments, public.site_settings
to authenticated;
grant execute on function public.track_view(uuid) to anon, authenticated;
grant execute on function public.react(uuid, text) to anon, authenticated;
