create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  is_anonymous boolean not null default true,
  topics text[] not null default '{}',
  intensity smallint not null default 5,
  is_available boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (display_name is null or char_length(display_name) <= 80),
  constraint profiles_topics_count check (cardinality(topics) <= 20),
  constraint profiles_topics_not_null check (array_position(topics, null) is null),
  constraint profiles_intensity_range check (intensity between 1 and 10)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  participant_a uuid not null references public.profiles (id) on delete cascade,
  participant_b uuid not null references public.profiles (id) on delete cascade,
  shared_topics text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  constraint matches_distinct_participants check (participant_a < participant_b)
);

create index matches_participant_a_active_idx on public.matches (participant_a) where status = 'active';
create index matches_participant_b_active_idx on public.matches (participant_b) where status = 'active';

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint messages_body_length check (char_length(btrim(body)) between 1 and 2000)
);

create index messages_match_created_idx on public.messages (match_id, created_at);

alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;

create policy profiles_read_own
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy matches_read_participant
  on public.matches for select to authenticated
  using ((select auth.uid()) in (participant_a, participant_b));

create policy messages_read_participant
  on public.messages for select to authenticated
  using (
    exists (
      select 1
      from public.matches
      where matches.id = messages.match_id
        and matches.status = 'active'
        and (select auth.uid()) in (matches.participant_a, matches.participant_b)
    )
  );

create policy messages_insert_participant
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1
      from public.matches
      where matches.id = messages.match_id
        and matches.status = 'active'
        and (select auth.uid()) in (matches.participant_a, matches.participant_b)
    )
  );

grant select, insert, update on public.profiles to authenticated;
grant select on public.matches to authenticated;
grant select, insert on public.messages to authenticated;

create or replace function public.request_peer_match(p_topics text[], p_intensity smallint)
returns table (
  match_id uuid,
  peer_id uuid,
  peer_display_name text,
  peer_is_anonymous boolean,
  shared_topics text[]
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_topics text[];
  v_peer public.profiles%rowtype;
  v_match public.matches%rowtype;
  v_shared_topics text[];
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;

  if p_intensity is null or p_intensity not between 1 and 10 then
    raise exception 'Intensity must be between 1 and 10';
  end if;

  select coalesce(array_agg(distinct left(btrim(topic), 80)), '{}')
  into v_topics
  from unnest(coalesce(p_topics, '{}')) as input(topic)
  where btrim(topic) <> '';

  if cardinality(v_topics) > 20 then
    raise exception 'A maximum of 20 topics is allowed';
  end if;

  perform pg_advisory_xact_lock(6082217);

  select *
  into v_match
  from public.matches
  where status = 'active'
    and v_user_id in (participant_a, participant_b)
  limit 1;

  if found then
    return query
      select v_match.id,
             peer.id,
             case when peer.is_anonymous then 'Peer' else coalesce(nullif(peer.display_name, ''), 'Peer') end,
             peer.is_anonymous,
             v_match.shared_topics
      from public.profiles as peer
      where peer.id = case
        when v_match.participant_a = v_user_id then v_match.participant_b
        else v_match.participant_a
      end;
    return;
  end if;

  insert into public.profiles (id, topics, intensity, is_available, updated_at)
  values (v_user_id, v_topics, p_intensity, true, now())
  on conflict (id) do update
    set topics = excluded.topics,
        intensity = excluded.intensity,
        is_available = true,
        updated_at = now();

  select profile.*
  into v_peer
  from public.profiles as profile
  where profile.id <> v_user_id
    and profile.is_available
    and profile.updated_at > now() - interval '10 minutes'
    and not exists (
      select 1
      from public.matches as active_match
      where active_match.status = 'active'
        and profile.id in (active_match.participant_a, active_match.participant_b)
    )
  order by (profile.topics && v_topics) desc, profile.updated_at asc
  for update of profile skip locked
  limit 1;

  if not found then
    return;
  end if;

  select coalesce(array_agg(topic), '{}')
  into v_shared_topics
  from (
    select unnest(v_topics) as topic
    intersect
    select unnest(v_peer.topics) as topic
  ) as shared;

  update public.profiles
  set is_available = false,
      updated_at = now()
  where id in (v_user_id, v_peer.id);

  insert into public.matches (participant_a, participant_b, shared_topics)
  values (least(v_user_id, v_peer.id), greatest(v_user_id, v_peer.id), v_shared_topics)
  returning * into v_match;

  return query
    select v_match.id,
           v_peer.id,
           case when v_peer.is_anonymous then 'Peer' else coalesce(nullif(v_peer.display_name, ''), 'Peer') end,
           v_peer.is_anonymous,
           v_shared_topics;
end;
$$;

create or replace function public.get_match_peer(p_match_id uuid)
returns table (
  match_id uuid,
  peer_id uuid,
  peer_display_name text,
  peer_is_anonymous boolean,
  shared_topics text[]
)
language sql
security definer
set search_path = public, pg_temp
as $$
  select match_row.id,
         peer.id,
         case when peer.is_anonymous then 'Peer' else coalesce(nullif(peer.display_name, ''), 'Peer') end,
         peer.is_anonymous,
         match_row.shared_topics
  from public.matches as match_row
  join public.profiles as peer
    on peer.id = case
      when match_row.participant_a = (select auth.uid()) then match_row.participant_b
      else match_row.participant_a
    end
  where match_row.id = p_match_id
    and match_row.status = 'active'
    and (select auth.uid()) in (match_row.participant_a, match_row.participant_b);
$$;

create or replace function public.get_active_match()
returns table (
  match_id uuid,
  peer_id uuid,
  peer_display_name text,
  peer_is_anonymous boolean,
  shared_topics text[]
)
language sql
security definer
set search_path = public, pg_temp
as $$
  select peer_info.*
  from public.matches as match_row
  cross join lateral public.get_match_peer(match_row.id) as peer_info
  where match_row.status = 'active'
    and (select auth.uid()) in (match_row.participant_a, match_row.participant_b)
  limit 1;
$$;

create or replace function public.leave_match(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;

  update public.matches
  set status = 'closed',
      closed_at = now()
  where id = p_match_id
    and status = 'active'
    and auth.uid() in (participant_a, participant_b);

  update public.profiles
  set is_available = false,
      updated_at = now()
  where id = auth.uid();
end;
$$;

revoke all on function public.request_peer_match(text[], smallint) from public, anon;
revoke all on function public.get_match_peer(uuid) from public, anon;
revoke all on function public.get_active_match() from public, anon;
revoke all on function public.leave_match(uuid) from public, anon;
grant execute on function public.request_peer_match(text[], smallint) to authenticated;
grant execute on function public.get_match_peer(uuid) to authenticated;
grant execute on function public.get_active_match() to authenticated;
grant execute on function public.leave_match(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
    ) then
      alter publication supabase_realtime add table public.matches;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;
  end if;
end;
$$;
