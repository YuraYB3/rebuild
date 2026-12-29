-- RE:BUILD: initial schema.
--
-- Every table follows one pattern:
--   * (user_id, id) is the key. Ids are text and are made on the device, so rows can be created offline.
--   * updated_at is the time of the edit on the device. The newest edit wins.
--   * synced_at is set by the server on every write. Devices use it to ask "what changed since last time?".
--   * deleted_at marks a deleted row, so that other devices learn about the deletion.
--   * Row Level Security limits every operation to the owner.

create table public.profiles (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id = 'me'),
  name text not null default '' check (char_length(name) <= 200),
  recovery_start date,
  recovery_target date,
  weekly_goal_minutes integer not null default 300 check (weekly_goal_minutes between 0 and 10080),
  preferred_minutes integer not null default 25 check (preferred_minutes between 5 and 240),
  default_mode text not null default 'normal' check (default_mode in ('low', 'normal', 'high')),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.lesson_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null, -- the lesson's slug
  track text not null default 'learn' check (track in ('learn', 'refresh')),
  status text not null default 'untouched' check (status in ('untouched', 'in_progress', 'completed')),
  bookmarked boolean not null default false,
  opened_at timestamptz,
  completed_at timestamptz,
  quiz_score real check (quiz_score between 0 and 1),
  note text not null default '',
  srs jsonb,
  due_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.learning_sessions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  domain text not null check (domain in ('flutter', 'english', 'psychology', 'discover')),
  title text not null,
  lesson_id text,
  minutes integer not null check (minutes between 1 and 1440),
  day date not null,
  started_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null default '',
  body text not null default '',
  category text not null default '',
  tags text[] not null default '{}',
  linked_note_ids text[] not null default '{}',
  lesson_ids text[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.highlights (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  lesson_id text not null,
  quote text not null,
  comment text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.vocab_cards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  term text not null,
  definition text not null default '',
  translation text not null default '',
  example text not null default '',
  topic text not null default '',
  note text not null default '',
  srs jsonb,
  due_at timestamptz,
  first_reviewed_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.reviews (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('vocab', 'lesson')),
  ref_id text not null,
  rating smallint not null check (rating between 1 and 4),
  day date not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.media_entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('book', 'podcast', 'documentary', 'film', 'video', 'article')),
  title text not null,
  creator text not null default '',
  category text not null default '',
  status text not null default 'want' check (status in ('want', 'in_progress', 'completed')),
  rating smallint check (rating between 1 and 5),
  review text not null default '',
  notes text not null default '',
  takeaways text not null default '',
  url text not null default '',
  lesson_ids text[] not null default '{}',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.reflections (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null, -- the day
  day date not null,
  learned text not null default '',
  interesting text not null default '',
  next text not null default '',
  feeling smallint check (feeling between 1 and 5),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.daily_plans (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null, -- the day
  day date not null,
  mode text not null check (mode in ('low', 'normal', 'high')),
  items jsonb not null default '[]',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.achievements (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  unlocked_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- Runs before every write: an older edit never replaces a newer one, and the server stamps the row.
create function public.apply_sync_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

revoke execute on function public.apply_sync_rules() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'lesson_progress', 'learning_sessions', 'notes', 'highlights', 'vocab_cards',
    'reviews', 'media_entries', 'reflections', 'daily_plans', 'achievements'
  ] loop
    execute format('create index %I on public.%I (user_id, synced_at)', t || '_sync_idx', t);
    execute format('create trigger apply_sync_rules before insert or update on public.%I for each row execute function public.apply_sync_rules()', t);

    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Owner can read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "Owner can add" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "Owner can change" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "Owner can delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);

    -- Signed-out visitors get no access at all, not only empty results.
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;
