create table public.guide_profiles (
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 world text not null, revision uuid not null, payload jsonb not null,
 primary key(owner,world));
alter table public.guide_profiles enable row level security;
revoke all on public.guide_profiles from anon;
grant select,insert,update on public.guide_profiles to authenticated;
create policy "own data" on public.guide_profiles for all to authenticated using(auth.uid()=owner) with check(auth.uid()=owner);
