-- Romanews24 production schema, additive-friendly baseline.
-- Run on a new project OR review against existing tables before applying.
create extension if not exists pgcrypto;

do $$ begin create type public.user_role as enum ('admin','editor'); exception when duplicate_object then null; end $$;
do $$ begin create type public.post_status as enum ('draft','scheduled','published'); exception when duplicate_object then null; end $$;
do $$ begin create type public.newspaper_status as enum ('draft','scheduled','published'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text, role public.user_role not null default 'editor',
 avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 slug text not null unique, description text, color text default '#7d1024',
 created_at timestamptz not null default now()
);
create table if not exists public.tags (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 slug text not null unique, created_at timestamptz not null default now()
);
create table if not exists public.posts (
 id uuid primary key default gen_random_uuid(), author_id uuid references public.profiles(id),
 category_id uuid references public.categories(id) on delete set null,
 title text not null, slug text not null unique, excerpt text, content text not null default '',
 cover_image text, status public.post_status not null default 'draft',
 published_at timestamptz, is_breaking boolean not null default false,
 views_count bigint not null default 0, search_vector tsvector generated always as
 (setweight(to_tsvector('italian',coalesce(title,'')),'A') ||
  setweight(to_tsvector('italian',coalesce(excerpt,'')),'B') ||
  setweight(to_tsvector('italian',coalesce(content,'')),'C')) stored,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.post_tags (
 post_id uuid references public.posts(id) on delete cascade,
 tag_id uuid references public.tags(id) on delete cascade, primary key(post_id,tag_id)
);
create table if not exists public.post_images (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
 image_url text not null, alt_text text, position int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.post_views (
 id bigserial primary key, post_id uuid not null references public.posts(id) on delete cascade,
 viewer_hash text, viewed_at timestamptz not null default now()
);
create index if not exists post_views_post_date_idx on public.post_views(post_id,viewed_at desc);
create table if not exists public.post_reactions (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
 visitor_key text not null, reaction text not null default 'like' check(reaction in ('like','❤️','🔥','💛')),
 created_at timestamptz not null default now(), unique(post_id,visitor_key)
);
create table if not exists public.comments (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
 author_name text not null, body text not null check(length(body) between 2 and 2000),
 approved boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.daily_newspapers (
 id uuid primary key default gen_random_uuid(), edition_date date not null unique,
 title text not null, subtitle text, status public.newspaper_status not null default 'draft',
 generated_at timestamptz, published_at timestamptz, editor_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.newspaper_posts (
 newspaper_id uuid not null references public.daily_newspapers(id) on delete cascade,
 post_id uuid not null references public.posts(id) on delete cascade,
 position int not null default 0, is_featured boolean not null default false,
 primary key(newspaper_id,post_id), unique(newspaper_id,position)
);
create table if not exists public.news_suggestions (
 id uuid primary key default gen_random_uuid(), source_url text not null,
 source_name text, suggested_title text, suggested_excerpt text, suggested_image text,
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 submitted_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create index if not exists posts_status_published_idx on public.posts(status,published_at desc);
create index if not exists posts_category_idx on public.posts(category_id,published_at desc);
create index if not exists posts_search_idx on public.posts using gin(search_vector);

-- Keep profile creation linked to Supabase Auth. New users default to editor;
-- promote the first admin manually in SQL after verifying the account.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,display_name,role) values(new.id,coalesce(new.raw_user_meta_data->>'name',split_part(new.email,'@',1)),'editor') on conflict(id) do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','editor'));
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
create or replace function public.track_post_view(post_uuid uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 update public.posts set views_count=views_count+1 where id=post_uuid and status='published';
 insert into public.post_views(post_id) select post_uuid where exists(select 1 from public.posts where id=post_uuid and status='published');
end $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.posts enable row level security;
alter table public.post_tags enable row level security;
alter table public.post_images enable row level security;
alter table public.post_views enable row level security;
alter table public.post_reactions enable row level security;
alter table public.comments enable row level security;
alter table public.daily_newspapers enable row level security;
alter table public.newspaper_posts enable row level security;
alter table public.news_suggestions enable row level security;
alter table public.site_settings enable row level security;

-- Remove only named policies on rerun; data is never deleted.
drop policy if exists "public read profiles own" on public.profiles;
create policy "public read profiles own" on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
drop policy if exists "staff manage profiles" on public.profiles;
create policy "staff manage profiles" on public.profiles for update to authenticated using(public.is_admin()) with check(public.is_admin());

drop policy if exists "public categories read" on public.categories;
create policy "public categories read" on public.categories for select to anon,authenticated using(true);
drop policy if exists "admin categories write" on public.categories;
create policy "admin categories write" on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());

drop policy if exists "public tags read" on public.tags;
create policy "public tags read" on public.tags for select to anon,authenticated using(true);
drop policy if exists "staff tags write" on public.tags;
create policy "staff tags write" on public.tags for all to authenticated using(public.is_staff()) with check(public.is_staff());

drop policy if exists "public published posts read" on public.posts;
create policy "public published posts read" on public.posts for select to anon,authenticated using(status='published' and published_at<=now() or public.is_staff());
drop policy if exists "staff posts insert" on public.posts;
create policy "staff posts insert" on public.posts for insert to authenticated with check(public.is_staff() and author_id=auth.uid());
drop policy if exists "staff posts update" on public.posts;
create policy "staff posts update" on public.posts for update to authenticated using(public.is_staff()) with check(public.is_staff());
drop policy if exists "staff posts delete" on public.posts;
create policy "staff posts delete" on public.posts for delete to authenticated using(public.is_admin());

drop policy if exists "public post tags read" on public.post_tags;
create policy "public post tags read" on public.post_tags for select to anon,authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.status='published' and p.published_at<=now()) or public.is_staff());
drop policy if exists "staff post tags write" on public.post_tags;
create policy "staff post tags write" on public.post_tags for all to authenticated using(public.is_staff()) with check(public.is_staff());

drop policy if exists "public post images read" on public.post_images;
create policy "public post images read" on public.post_images for select to anon,authenticated using(exists(select 1 from public.posts p where p.id=post_id and p.status='published' and p.published_at<=now()) or public.is_staff());
drop policy if exists "staff post images write" on public.post_images;
create policy "staff post images write" on public.post_images for all to authenticated using(public.is_staff()) with check(public.is_staff());

drop policy if exists "public view stats hidden" on public.post_views;
create policy "public view stats hidden" on public.post_views for select to authenticated using(public.is_staff());
drop policy if exists "public insert views" on public.post_views;
create policy "public insert views" on public.post_views for insert to anon,authenticated with check(true);

drop policy if exists "public reactions read" on public.post_reactions;
create policy "public reactions read" on public.post_reactions for select to anon,authenticated using(true);
drop policy if exists "visitor add reaction" on public.post_reactions;
create policy "visitor add reaction" on public.post_reactions for insert to anon,authenticated with check(true);

drop policy if exists "public approved comments read" on public.comments;
create policy "public approved comments read" on public.comments for select to anon,authenticated using(approved or public.is_staff());
drop policy if exists "public submit comment" on public.comments;
create policy "public submit comment" on public.comments for insert to anon,authenticated with check(approved=false);
drop policy if exists "staff moderate comments" on public.comments;
create policy "staff moderate comments" on public.comments for update to authenticated using(public.is_staff()) with check(public.is_staff());
drop policy if exists "admin delete comments" on public.comments;
create policy "admin delete comments" on public.comments for delete to authenticated using(public.is_admin());

drop policy if exists "public published newspapers read" on public.daily_newspapers;
create policy "public published newspapers read" on public.daily_newspapers for select to anon,authenticated using(status='published' or public.is_staff());
drop policy if exists "staff newspapers manage" on public.daily_newspapers;
create policy "staff newspapers manage" on public.daily_newspapers for all to authenticated using(public.is_staff()) with check(public.is_staff());
drop policy if exists "public newspaper links read" on public.newspaper_posts;
create policy "public newspaper links read" on public.newspaper_posts for select to anon,authenticated using(exists(select 1 from public.daily_newspapers d where d.id=newspaper_id and d.status='published') or public.is_staff());
drop policy if exists "staff newspaper links manage" on public.newspaper_posts;
create policy "staff newspaper links manage" on public.newspaper_posts for all to authenticated using(public.is_staff()) with check(public.is_staff());

drop policy if exists "staff suggestions manage" on public.news_suggestions;
create policy "staff suggestions manage" on public.news_suggestions for all to authenticated using(public.is_staff()) with check(public.is_staff());
drop policy if exists "public settings read" on public.site_settings;
create policy "public settings read" on public.site_settings for select to anon,authenticated using(key in ('breaking_news','social_links'));
drop policy if exists "admin settings manage" on public.site_settings;
create policy "admin settings manage" on public.site_settings for all to authenticated using(public.is_admin()) with check(public.is_admin());

-- Explicit grants complement RLS; they do not bypass it.
grant usage on schema public to anon,authenticated;
grant select on public.categories,public.tags,public.posts,public.post_tags,public.post_images,public.daily_newspapers,public.newspaper_posts,public.post_reactions to anon,authenticated;
grant insert on public.post_views,public.post_reactions,public.comments to anon,authenticated;
grant select,insert,update,delete on public.profiles,public.categories,public.tags,public.posts,public.post_tags,public.post_images,public.daily_newspapers,public.newspaper_posts,public.news_suggestions,public.site_settings,public.comments to authenticated;
grant select on public.post_views to authenticated;
grant usage,select on sequence public.post_views_id_seq to authenticated;
grant execute on function public.track_post_view(uuid) to anon,authenticated;

-- Storage bucket. Public read; only staff can upload/update/delete.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('romanews-media','romanews-media',true,8388608,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do nothing;
drop policy if exists "public media read" on storage.objects;
create policy "public media read" on storage.objects for select to anon,authenticated using(bucket_id='romanews-media');
drop policy if exists "staff media upload" on storage.objects;
create policy "staff media upload" on storage.objects for insert to authenticated with check(bucket_id='romanews-media' and public.is_staff());
drop policy if exists "staff media update" on storage.objects;
create policy "staff media update" on storage.objects for update to authenticated using(bucket_id='romanews-media' and public.is_staff()) with check(bucket_id='romanews-media' and public.is_staff());
drop policy if exists "staff media delete" on storage.objects;
create policy "staff media delete" on storage.objects for delete to authenticated using(bucket_id='romanews-media' and public.is_staff());

-- Starter categories, safe to re-run.
insert into public.categories(name,slug) values
 ('Calciomercato','calciomercato'),('Partite','partite'),('Allenamento','allenamento'),
 ('Interviste','interviste'),('Società','societa'),('Giovanili','giovanili')
on conflict(slug) do nothing;
