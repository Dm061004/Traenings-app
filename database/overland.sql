-- Ture fra appen Overland. Køres efter opsaetning.sql; kan køres igen uden at slette noget.
-- Overland har sin egen nøgle, som kun kan aflevere punkter. Den kan ikke læse noget.
create table if not exists app.overland(
  profil text primary key references app.profiler(id) on delete cascade,
  hash bytea not null unique, sidst timestamptz);
create table if not exists app.raa_tur(
  profil text not null references app.profiler(id) on delete cascade,
  tur bigint not null, slags text, slut bigint, primary key(profil, tur));
-- app = turen er startet i træningsappen, som selv bestemmer start og slut
alter table app.raa_tur add column if not exists app boolean not null default false;
create table if not exists app.raa(
  profil text not null, tur bigint not null, t bigint not null,
  lat float8 not null, lon float8 not null, acc real not null, primary key(profil, tur, t),
  foreign key(profil, tur) references app.raa_tur(profil, tur) on delete cascade);
alter table app.overland enable row level security;
alter table app.raa_tur enable row level security;
alter table app.raa enable row level security;
revoke all on app.overland, app.raa_tur, app.raa from public;

create or replace function app.ms(x text) returns bigint language sql stable set search_path = '' as $$
  select case when x ~ '^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)$'
    then (extract(epoch from x::timestamptz) * 1000)::bigint end $$;
-- kun løb, gang og cykling; alt andet, fx bil og tog, bliver ikke gemt
create or replace function app.slags(x text) returns text language sql immutable set search_path = '' as $$
  select case when lower(x) = 'run' then 'lob' when lower(x) in ('walk','hike') then 'gang'
    when lower(x) in ('bicycle','ebike') then 'cykel' end $$;
revoke all on function app.ms(text), app.slags(text) from public;

create or replace function public.overland_noegle(n text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n); k text;
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  insert into app.overland(profil, hash) values(w, extensions.digest(k, 'sha256'))
    on conflict(profil) do update set hash = excluded.hash, sidst = null;
  return jsonb_build_object('noegle', k);
end $$;

create or replace function public.overland_ind(k text, b jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text; ts bigint := app.ms(b->'trip'->>'start'); r record;
begin
  update app.overland set sidst = now() where hash = extensions.digest(k, 'sha256') returning profil into w;
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  if jsonb_typeof(b->'locations') is distinct from 'array' or jsonb_array_length(b->'locations') > 2000
    then return jsonb_build_object('fejl', 'data'); end if;
  if (select count(*) from app.raa where profil = w) > 300000 then return jsonb_build_object('fejl', 'fuld'); end if;
  delete from app.raa_tur where profil = w and app and tur < (extract(epoch from now()) * 1000)::bigint - 259200000;
  for r in
    with f as (select x->'properties' as p, x->'geometry'->'coordinates' as c from jsonb_array_elements(b->'locations') x
        where jsonb_typeof(x->'properties') = 'object'),
      slut as (select app.ms(p->>'start') as a, app.ms(p->>'end') as z, p->>'mode' as mode from f where p->>'type' = 'trip'),
      pkt as (select app.ms(p->>'timestamp') as t, p, c from f
        where p->>'type' is distinct from 'trip' and not p ? 'action' and jsonb_typeof(c) = 'array'
          and jsonb_typeof(c->0) = 'number' and jsonb_typeof(c->1) = 'number'),
      med as (select pkt.t, (c->>1)::float8 as lat, (c->>0)::float8 as lon,
          case when jsonb_typeof(p->'horizontal_accuracy') = 'number' then (p->>'horizontal_accuracy')::real else 0 end as acc,
          coalesce(v.tur, app.ms(p->>'trip_id'), s.a, case when pkt.t >= ts then ts end) as tur,
          case when v.tur is null then coalesce(p->>'trip_mode', s.mode, case when coalesce(app.ms(p->>'trip_id'), ts) = ts then b->'trip'->>'mode' end) end as mode
        from pkt left join lateral (select * from slut where pkt.t between slut.a and slut.z limit 1) s on true
          left join lateral (select x.tur from app.raa_tur x where x.profil = w and x.app
            and pkt.t between x.tur - 2000 and coalesce(x.slut + 120000, x.tur + 86400000) order by x.tur desc limit 1) v on true)
    -- Overland 1.3 skriver ikke typen på punkterne; så er den ukendt, til turen er slut
    select 1 as art, tur, app.slags(mode) as slags, null::bigint as slut, jsonb_agg(jsonb_build_array(t, lat, lon, acc)) as p from med
      where t is not null and tur is not null and (mode is null or app.slags(mode) is not null) and abs(lat) <= 90 and abs(lon) <= 180 group by tur, app.slags(mode)
    union all select 2, a, app.slags(mode), z, null from slut where a is not null and z >= a
    order by 1
  loop
    if r.art = 2 and r.slags is null then delete from app.raa_tur where profil = w and tur = r.tur; continue; end if;
    insert into app.raa_tur(profil, tur, slags, slut) values(w, r.tur, r.slags, r.slut)
      on conflict(profil, tur) do update set slags = coalesce(excluded.slags, app.raa_tur.slags), slut = coalesce(excluded.slut, app.raa_tur.slut);
    insert into app.raa(profil, tur, t, lat, lon, acc)
      select w, r.tur, (x->>0)::bigint, (x->>1)::float8, (x->>2)::float8, (x->>3)::real from jsonb_array_elements(r.p) x
      on conflict do nothing;
  end loop;
  return jsonb_build_object('ok', true, 'aktiv', exists(select 1 from app.raa_tur where profil = w and app and slut is null
    and tur > (extract(epoch from now()) * 1000)::bigint - 43200000));
end $$;

-- færdige ture til appen, som regner dem ud og gemmer dem som almindelige ture
create or replace function public.raa_hent(n text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n); g bigint := (extract(epoch from now()) * 1000)::bigint - 86400000;
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  return jsonb_build_object(
    'sat', exists(select 1 from app.overland where profil = w),
    'sidst', (select extract(epoch from sidst) * 1000 from app.overland where profil = w),
    'igang', exists(select 1 from app.raa_tur where profil = w and not app and slut is null and tur > g),
    'ture', coalesce((select jsonb_agg(jsonb_build_object('tur', q.tur, 'slags', q.slags, 'slut', q.slut, 'p',
        coalesce((select jsonb_agg(jsonb_build_array(t, lat, lon, acc) order by t) from app.raa r where r.profil = w and r.tur = q.tur), '[]'::jsonb)))
      from (select * from app.raa_tur where profil = w and not app and (slut is not null or tur < g) order by tur limit 3) q), '[]'::jsonb));
end $$;

-- træningsappen melder start (slut = 0) og slut på en tur og får de punkter, Overland har sendt siden sidst
create or replace function public.maal(n text, t0 bigint, slags text, slut bigint, siden bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n); nu bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  if t0 is null or t0 < nu - 259200000 or t0 > nu + 600000 or slags is null or slags not in ('lob','gang','cykel') then return jsonb_build_object('fejl', 'data'); end if;
  insert into app.raa_tur as x (profil, tur, slags, slut, app) values(w, t0, maal.slags, nullif(maal.slut, 0), true)
    on conflict(profil, tur) do update set slut = excluded.slut, app = true;
  return jsonb_build_object('sidst', (select extract(epoch from o.sidst) * 1000 from app.overland o where o.profil = w),
    'p', coalesce((select jsonb_agg(jsonb_build_array(q.t, q.lat, q.lon, q.acc) order by q.t) from
      (select * from app.raa r where r.profil = w and r.tur = t0 and r.t > coalesce(siden, 0) order by r.t limit 5000) q), '[]'::jsonb));
end $$;

create or replace function public.raa_faerdig(n text, ture jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w text := app.hvem(n);
begin
  if w is null then return jsonb_build_object('fejl', 'noegle'); end if;
  if jsonb_typeof(ture) <> 'array' then return jsonb_build_object('fejl', 'data'); end if;
  delete from app.raa_tur where profil = w and tur in (select x::bigint from jsonb_array_elements_text(ture) x where x ~ '^\d{1,15}$');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.overland_noegle(text), public.overland_ind(text, jsonb), public.raa_hent(text), public.raa_faerdig(text, jsonb), public.maal(text, bigint, text, bigint, bigint) from public;
grant execute on function public.overland_noegle(text), public.overland_ind(text, jsonb), public.raa_hent(text), public.raa_faerdig(text, jsonb), public.maal(text, bigint, text, bigint, bigint) to anon;
notify pgrst, 'reload schema';
