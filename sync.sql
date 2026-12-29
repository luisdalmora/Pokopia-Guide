begin;
create table if not exists public.guide_profiles (
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 world text not null check (world in ('Main game')),
 revision uuid not null, payload jsonb not null check(jsonb_typeof(payload)='object' and payload ? 'version' and payload->>'version'='1'),
 primary key(owner,world));
alter table public.guide_profiles enable row level security;
revoke all on public.guide_profiles from public,anon,authenticated;
grant select,insert,update on public.guide_profiles to authenticated;
drop policy if exists "own data" on public.guide_profiles;
create policy "own data" on public.guide_profiles for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
commit;
