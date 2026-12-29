begin;
create schema if not exists guide_private;
revoke all on schema guide_private from public,anon,authenticated;
create table if not exists guide_private.worlds (
 link_hash text primary key, revision uuid default gen_random_uuid() not null,
 payload jsonb not null check(jsonb_typeof(payload)='object' and payload->>'version'='1' and jsonb_typeof(payload->'flags')='object' and octet_length(payload::text)<2000000)
);
alter table guide_private.worlds enable row level security;
revoke all on guide_private.worlds from public,anon,authenticated;
create or replace function public.personal_world(link text, previous uuid default null, changes jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare h text; answer jsonb;
begin
 if link is null or link !~ '^[0-9a-f]{64}$' then raise exception 'Invalid link';end if;
 h:=encode(sha256(convert_to(link,'UTF8')),'hex');
 if changes is null then
  select jsonb_build_object('revision',revision,'payload',payload) into answer from guide_private.worlds where link_hash=h;
  if answer is null then raise exception 'Invalid link';end if;
 else
  update guide_private.worlds set payload=changes, revision=gen_random_uuid() where link_hash=h and revision=previous returning to_jsonb(revision) into answer;
 end if;
 return answer;
end $$;
revoke all on function public.personal_world(text,uuid,jsonb) from public;
grant execute on function public.personal_world(text,uuid,jsonb) to anon, authenticated;
commit;
