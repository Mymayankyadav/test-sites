-- What the made-up sites remember. Nobody reaches the tables from outside; only the function "town" calls the three below.
create schema if not exists town;
create table if not exists town.sessions (id text primary key, site text not null, version int not null default 1, person text not null default '', data jsonb not null, made timestamptz not null default now(), seen timestamptz not null default now());
create index if not exists sessions_seen on town.sessions (seen);
create index if not exists sessions_made on town.sessions (made);
create table if not exists town.people (site text, name text, version int not null default 1, data jsonb not null, primary key (site, name));
create table if not exists town.orders (site text, number text, person text not null default '', session text not null default '', data jsonb not null, placed timestamptz not null default now(), primary key (site, number));
create index if not exists orders_person on town.orders (site, person, placed desc);
create index if not exists orders_session on town.orders (session) where session <> '';
create table if not exists town.mail (id bigint generated always as identity primary key, person text not null, sender text not null, words text not null, at bigint not null);
create index if not exists mail_person on town.mail (person, id desc);
create table if not exists town.stock (site text, key text, used int not null, at timestamptz not null default now(), primary key (site, key));
-- changed from outside while testing: signIn, minutes (how long a sign-in lasts), slow (ms), down (true or words), ahead (minutes the shop's clock is ahead). site '*' = all
create table if not exists town.rules (site text primary key, data jsonb not null default '{}');
-- the memory of a whole site in sites/, one row each
create table if not exists town.shared (site text primary key, version int not null default 1, data jsonb not null);
alter table town.shared enable row level security;
create sequence if not exists town.number start 20481;
alter table town.sessions enable row level security; alter table town.people enable row level security; alter table town.orders enable row level security;
alter table town.mail enable row level security; alter table town.stock enable row level security; alter table town.rules enable row level security;

create or replace function public.town_open(p_site text, p_session text, p_name text, p_writes boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s town.sessions; who text[];
begin
  if random() < 0.005 then
    delete from town.sessions where seen < now() - interval '40 days' or (person = '' and seen < now() - interval '5 days');
    delete from town.mail where id < (select coalesce(max(id), 0) - 5000 from town.mail);
    delete from town.stock where at < now() - interval '3 days';
  end if;
  if p_session <> '' then
    select * into s from town.sessions where id = p_session and site = p_site;
    if s.seen < now() - interval '1 hour' then update town.sessions set seen = now() where id = s.id; end if;
  end if;
  if s.id is null and p_writes and (select count(*) from town.sessions where made > now() - interval '10 minutes') > 400 then return '{"full": true}'; end if;
  who := array_remove(array[nullif(s.person, ''), nullif(s.data ->> 'asked', ''), nullif(p_name, '')], null);
  return jsonb_build_object(
    'rules', coalesce((select data from town.rules where site = '*'), '{}') || coalesce((select data from town.rules where site = p_site), '{}'),
    'session', case when s.id is not null then jsonb_build_object('version', s.version, 'data', s.data) end,
    'people', (select coalesce(jsonb_object_agg(name, jsonb_build_object('version', version, 'data', data)), '{}') from town.people where site = p_site and name = any(who)),
    'orders', (select coalesce(jsonb_agg(o.data order by o.placed), '[]') from (select data, placed from town.orders where site = p_site
        and ((s.person <> '' and person = s.person) or (person = '' and session <> '' and session = s.id)) order by placed desc limit 30) o),
    'stock', (select coalesce(jsonb_object_agg(key, used), '{}') from town.stock where site = p_site and at > now() - interval '2 days'),
    'shared', (select jsonb_build_object('version', version, 'data', data) from town.shared where site = p_site),
    'number', case when p_writes then nextval('town.number') end);
end $$;

-- everything of one call, or nothing: when a row was changed in between, the caller starts again
create or replace function public.town_close(p jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare x jsonb; n int; s jsonb := p -> 'session'; v_site text := p ->> 'site';
begin
  if s is not null then
    if (s ->> 'version')::int = 0 then insert into town.sessions (id, site, person, data) values (s ->> 'id', v_site, s ->> 'person', s -> 'data');
    else update town.sessions set id = s ->> 'id', version = version + 1, person = s ->> 'person', data = s -> 'data', seen = now()
      where id = coalesce(nullif(s ->> 'was', ''), s ->> 'id') and version = (s ->> 'version')::int; end if;
    get diagnostics n = row_count; if n <> 1 then raise exception 'again' using errcode = 'PT409'; end if;
  end if;
  for x in select * from jsonb_array_elements(p -> 'people') loop
    if (x ->> 'version')::int = 0 then insert into town.people (site, name, data) values (v_site, x ->> 'name', x -> 'data') on conflict do nothing;
    else update town.people set version = version + 1, data = x -> 'data' where site = v_site and name = x ->> 'name' and version = (x ->> 'version')::int; end if;
    get diagnostics n = row_count; if n <> 1 then raise exception 'again' using errcode = 'PT409'; end if;
  end loop;
  if p ? 'shared' then
    if (p #>> '{shared,version}')::int = 0 then insert into town.shared (site, data) values (v_site, p #> '{shared,data}') on conflict do nothing;
    else update town.shared set version = version + 1, data = p #> '{shared,data}' where site = v_site and version = (p #>> '{shared,version}')::int; end if;
    get diagnostics n = row_count; if n <> 1 then raise exception 'again' using errcode = 'PT409'; end if;
  end if;
  insert into town.orders (site, number, person, session, data) select v_site, o ->> 'number', o ->> 'person', coalesce(s ->> 'id', ''), o -> 'data' from jsonb_array_elements(p -> 'orders') o;
  insert into town.stock as t (site, key, used) select v_site, k ->> 'key', (k ->> 'add')::int from jsonb_array_elements(p -> 'stock') k on conflict (site, key) do update set used = t.used + excluded.used, at = now();
  insert into town.mail (person, sender, words, at) select m ->> 'to', m ->> 'from', m ->> 'words', (m ->> 'at')::bigint from jsonb_array_elements(p -> 'mail') m;
  return true;
end $$;

create or replace function public.town_post(p_name text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('from', sender, 'words', words, 'at', at) order by id desc), '[]') from (select * from town.mail where person = p_name order by id desc limit 20) m $$;

revoke all on function public.town_open(text, text, text, boolean), public.town_close(jsonb), public.town_post(text) from public, anon, authenticated;
grant execute on function public.town_open(text, text, text, boolean), public.town_close(jsonb), public.town_post(text) to service_role;
