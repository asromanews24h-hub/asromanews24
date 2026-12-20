-- Seed iniziale: categorie, tag e notizie di ESEMPIO (contenuti fittizi, sostituiscili).
insert into public.categories (name, slug, color, sort_order) values
  ('Calciomercato','calciomercato','#F0BC42',1),
  ('Partita','partita','#8E1F2F',2),
  ('Allenamento','allenamento','#2F6F4F',3),
  ('Interviste','interviste','#5A0A14',4),
  ('Conferenza stampa','conferenza-stampa','#B8860B',5),
  ('Società','societa','#444444',6)
on conflict do nothing;

insert into public.tags (name, slug) values
  ('Malen','malen'),('Gasperini','gasperini'),('Olimpico','olimpico'),('Trigoria','trigoria')
on conflict do nothing;

insert into public.posts (slug, title, excerpt, content, cover_url, category_id, status, publish_at, is_breaking, card)
select 'malen-posto-giusto-persone-giuste',
  'Malen: "Mi trovo al posto giusto, con le persone giuste"',
  'L''attaccante parla del suo momento: fiducia da compagni e allenatore.',
  E'Testo di esempio dell''intervista. Sostituisci con l''articolo reale.\n\nSecondo paragrafo di esempio.',
  'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200',
  (select id from public.categories where slug='interviste'),
  'published', now() - interval '2 hours', false,
  '{"speaker":"Donyell Malen","label":"Intervista","quote":"Oggi mi trovo al *posto giusto* e con le persone *giuste*. Ricevo *molta fiducia* da tutti i compagni e *dall''allenatore*"}'::jsonb
where not exists (select 1 from public.posts where slug='malen-posto-giusto-persone-giuste');

insert into public.posts (slug, title, excerpt, content, cover_url, category_id, status, publish_at, is_breaking, card)
select 'malen-allenamenti-gasperini-difficili',
  'Malen: "Gli allenamenti di Gasperini sono difficili, ma fanno bene"',
  'In conferenza stampa: carichi di lavoro duri, squadra in forma.',
  E'Testo di esempio della conferenza stampa.',
  'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=1200',
  (select id from public.categories where slug='conferenza-stampa'),
  'published', now() - interval '5 hours', true,
  '{"speaker":"Donyell Malen","label":"Conferenza stampa","quote":"Gli allenamenti di *Gasperini* sono molto *difficili*, ma è un *bene* per la squadra, sono tutti in *forma*"}'::jsonb
where not exists (select 1 from public.posts where slug='malen-allenamenti-gasperini-difficili');

insert into public.posts (slug, title, excerpt, content, cover_url, category_id, status, publish_at)
select 'trigoria-rifinitura-vigilia',
  'Trigoria, rifinitura alla vigilia: i convocati',
  'Ultimo allenamento prima della sfida, il punto sulla formazione.',
  E'Testo di esempio sulla rifinitura.',
  'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1200',
  (select id from public.categories where slug='allenamento'),
  'published', now() - interval '9 hours'
where not exists (select 1 from public.posts where slug='trigoria-rifinitura-vigilia');
