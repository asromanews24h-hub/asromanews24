-- Optional seed. Example posts are clearly marked as demo and should be replaced.
insert into public.tags(name,slug) values ('AS Roma','as-roma'),('Giallorossi','giallorossi')
on conflict(slug) do nothing;
