-- Kalorier og protein fra Apple Sundhed. Køres efter opsaetning.sql; kan køres igen uden at slette noget.
-- Genvejen på telefonen har sin egen nøgle, som kun kan aflevere dagens tal. Den kan ikke læse noget.
create table if not exists app.kost(
  profil text primary key references app.profiler(id) on delete cascade,
  hash bytea not null unique, sidst timestamptz);
alter table app.kost enable row level security;
revoke all on app.kost from public;

create or replace function public.kost_noegle(n text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n); k text;
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  insert into app.kost(profil, hash) values(w, extensions.digest(k, 'sha256'))
    on conflict(profil) do update set hash = excluded.hash, sidst = null;
  return jsonb_build_object('noegle', k);
end $$;

-- tallene er hele dagens sum, så et nyt kald erstatter det gamle. Et tal på 0 eller tomt rører ikke det, der står
create or replace function public.kost_ind(k text, b jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text; d text := to_char(now() at time zone 'Europe/Copenhagen', 'YYYY-MM-DD'); c numeric; p numeric; o jsonb;
begin
  update app.kost set sidst = now() where hash = extensions.digest(k, 'sha256') returning profil into w;
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  if jsonb_typeof(b->'kcal') = 'number' then c := round((b->>'kcal')::numeric); end if;
  if jsonb_typeof(b->'protein') = 'number' then p := round((b->>'protein')::numeric); end if;
  if c < 0 or c > 20000 or p < 0 or p > 1000 then return jsonb_build_object('fejl', 'data'); end if;
  c := nullif(c, 0); p := nullif(p, 0);
  if c is null and p is null then return jsonb_build_object('fejl', 'tom'); end if;
  perform pg_advisory_xact_lock(4711, 2);
  select data into o from app.docs where profil = w and samling = 'kost' and id = d;
  o := coalesce(o, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object('k', c, 'p', p)) || jsonb_build_object('at', (extract(epoch from now()) * 1000)::bigint);
  insert into app.docs(profil, samling, id, data, rev) values(w, 'kost', d, o, nextval('app.rev'))
    on conflict(profil, samling, id) do update set data = excluded.data, rev = excluded.rev;
  return jsonb_build_object('ok', true, 'k', o->'k', 'p', o->'p');
end $$;
revoke all on function public.kost_noegle(text), public.kost_ind(text, jsonb) from public;
grant execute on function public.kost_noegle(text), public.kost_ind(text, jsonb) to anon;
notify pgrst, 'reload schema';
