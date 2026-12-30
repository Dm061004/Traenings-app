-- Træningslog: database til to profiler. Kan køres igen uden at røre gemte data.
-- Tabellerne ligger i et lukket skema. Appen kan kun bruge de tre funktioner nederst.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists app;
revoke all on schema app from public;

create table if not exists app.profiler(
  id text primary key, navn text not null, kode text);
create table if not exists app.noegler(
  hash bytea primary key, profil text not null references app.profiler(id) on delete cascade,
  oprettet timestamptz not null default now());
create table if not exists app.forsoeg(
  profil text not null, tid timestamptz not null default now());
create sequence if not exists app.rev;
create table if not exists app.docs(
  profil text not null references app.profiler(id) on delete cascade,
  samling text not null, id text not null, data jsonb,
  rev bigint not null, primary key(profil, samling, id));
create index if not exists docs_rev on app.docs(profil, rev);
alter table app.profiler enable row level security;
alter table app.noegler enable row level security;
alter table app.forsoeg enable row level security;
alter table app.docs enable row level security;
revoke all on all tables in schema app from public;
revoke all on all sequences in schema app from public;

insert into app.profiler(id, navn) values('danial','Danial'),('hammar','Hammar')
on conflict do nothing;

-- Kun til SQL-editoren: sætter en ny kode og logger profilens telefoner ud.
create or replace function app.saet_kode(p text, k text) returns text
language plpgsql set search_path = '' as $$
begin
  if length(k) < 8 then raise exception 'Koden skal have mindst 8 tegn'; end if;
  update app.profiler set kode = extensions.crypt(k, extensions.gen_salt('bf', 10)) where id = p;
  if not found then raise exception 'Ukendt profil'; end if;
  delete from app.noegler where profil = p;
  delete from app.forsoeg where profil = p;
  return 'Koden er sat for ' || p;
end $$;
revoke all on function app.saet_kode(text, text) from public;

create or replace function app.hvem(n text) returns text
language sql stable set search_path = '' as $$
  select profil from app.noegler where hash = extensions.digest(n, 'sha256') $$;
revoke all on function app.hvem(text) from public;

-- Kode ind, nøgle ud. Højst 10 forkerte forsøg pr. profil på 15 minutter.
create or replace function public.log_ind(p text, k text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h text; n text;
begin
  perform pg_advisory_xact_lock(4711, 1);
  delete from app.forsoeg where tid < now() - interval '15 minutes';
  if (select count(*) from app.forsoeg where profil = p) >= 10 then
    return jsonb_build_object('fejl', 'vent'); end if;
  select kode into h from app.profiler where id = p;
  if h is null then return jsonb_build_object('fejl', 'kode'); end if;
  if length(k) > 72 or extensions.crypt(k, h) <> h then
    insert into app.forsoeg(profil) values(p);
    return jsonb_build_object('fejl', 'kode'); end if;
  n := encode(extensions.gen_random_bytes(32), 'hex');
  insert into app.noegler(hash, profil) values(extensions.digest(n, 'sha256'), p);
  return jsonb_build_object('noegle', n);
end $$;

-- Begge profiler må læse hinanden. Sender ændringer siden "siden".
create or replace function public.hent(n text, p text, siden bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if app.hvem(n) is null then return jsonb_build_object('fejl', 'noegle'); end if;
  return (select jsonb_build_object('rev', coalesce(max(rev), siden),
    'docs', coalesce(jsonb_agg(jsonb_build_array(samling, id, data)), '[]'::jsonb))
    from app.docs where profil = p and rev > siden);
end $$;

-- Man kan kun gemme i den profil, nøglen hører til. "a" er en liste af [samling, id, data]; data = null sletter.
create or replace function public.gem(n text, a jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n);
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  if jsonb_typeof(a) <> 'array' or jsonb_array_length(a) > 200 or length(a::text) > 2000000
    or exists(select 1 from jsonb_array_elements(a) x where jsonb_typeof(x) <> 'array'
      or coalesce(x->>0, '') not in ('exercises','days','programs','plans','body','prefs','runs','mad','varer')
      or coalesce(x->>1, '') !~ '^[A-Za-z0-9_-]{1,80}$'
      or coalesce(jsonb_typeof(x->2), 'null') not in ('object','null'))
    or (select count(*) from app.docs where profil = w) > 20000
  then return jsonb_build_object('fejl', 'data'); end if;
  -- én ad gangen, så ingen telefon kan springe en ændring over
  perform pg_advisory_xact_lock(4711, 2);
  insert into app.docs(profil, samling, id, data, rev)
    select w, x->>0, x->>1, nullif(x->2, 'null'::jsonb), nextval('app.rev')
    from (select distinct on (x->>0, x->>1) x from jsonb_array_elements(a) with ordinality t(x, o)
      order by x->>0, x->>1, o desc) q
  on conflict(profil, samling, id) do update set data = excluded.data, rev = excluded.rev;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.log_ind(text, text), public.hent(text, text, bigint), public.gem(text, jsonb) from public;
do $$ begin
  if exists(select 1 from pg_roles where rolname = 'anon') then
    grant execute on function public.log_ind(text, text), public.hent(text, text, bigint), public.gem(text, jsonb) to anon;
  end if; end $$;
notify pgrst, 'reload schema';

-- Tegninger af øvelserne (RepDB). Billederne ligger kun her og ikke i projektet, fordi licensen ikke tillader, at samlingen deles videre
create table if not exists app.tegninger(id text primary key, a bytea not null, b bytea not null);
alter table app.tegninger enable row level security;
revoke all on app.tegninger from public, anon, authenticated;
create or replace function public.tegning(n text, t text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if app.hvem(n) is null then return jsonb_build_object('fejl', 'noegle'); end if;
  return coalesce((select jsonb_build_object('a', translate(encode(a, 'base64'), E'\n', ''), 'b', translate(encode(b, 'base64'), E'\n', ''))
    from app.tegninger where id = t), jsonb_build_object('fejl', 'mangler'));
end $$;
revoke all on function public.tegning(text, text) from public;
grant execute on function public.tegning(text, text) to anon;

-- Animationer af øvelserne (© Gym visual, https://gymvisual.com/, brugt med tilladelse). Ligger kun her og ikke i projektet
create table if not exists app.animationer(id text primary key, a bytea not null, b bytea not null);
alter table app.animationer enable row level security;
revoke all on app.animationer from public, anon, authenticated;
create or replace function public.animation(n text, t text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if app.hvem(n) is null then return jsonb_build_object('fejl', 'noegle'); end if;
  return coalesce((select jsonb_build_object('a', translate(encode(a, 'base64'), E'\n', ''), 'b', translate(encode(b, 'base64'), E'\n', '')) from app.animationer where id = t), jsonb_build_object('fejl', 'mangler'));
end $$;
revoke all on function public.animation(text, text) from public;
grant execute on function public.animation(text, text) to anon;
