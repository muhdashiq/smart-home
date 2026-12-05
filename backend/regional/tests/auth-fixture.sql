-- Stock PostgreSQL stand-ins for the objects Supabase Auth/PostgREST provide.
-- Only use this fixture when creating disposable test databases.
do $$
begin
    if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
    if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end
$$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
