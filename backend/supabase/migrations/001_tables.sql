-- 001_tables.sql : core tables for Time Tracker
-- RLS is enabled here with no policies, so access is denied until 002_rls.sql.

create extension if not exists btree_gist with schema extensions;

create type public.user_role as enum ('employee', 'manager', 'admin');
create type public.entry_status as enum ('pending', 'approved', 'corrected');

-- Profiles -----------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  name                text not null check (char_length(trim(name)) between 1 and 100),
  role                public.user_role not null default 'employee',
  weekly_target_hours numeric(4, 1) not null default 40
                      check (weekly_target_hours between 0 and 80),
  avatar_path         text, -- storage path; signed URLs are created on read
  created_at          timestamptz not null default now()
);

-- Every new auth user becomes an 'employee'. The role is never read from sign-up
-- metadata, because the client controls that data.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'New user'), 100)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Planned shifts -----------------------------------------------------------
create table public.shifts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id),
  planned_start timestamptz not null,
  planned_end   timestamptz not null,
  location      text not null check (char_length(trim(location)) between 1 and 100),
  cancelled_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint shift_times_valid
    check (planned_end > planned_start and planned_end <= planned_start + interval '16 hours'),
  constraint shifts_do_not_overlap
    exclude using gist (user_id with =, tstzrange(planned_start, planned_end) with &&)
    where (cancelled_at is null)
);

create index shifts_start_idx on public.shifts (planned_start);

-- Time entries -------------------------------------------------------------
create table public.time_entries (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.profiles (id),
  shift_id                uuid references public.shifts (id),
  clock_in                timestamptz not null default now(),
  clock_out               timestamptz,
  status                  public.entry_status not null default 'pending',
  -- Set when the entry is closed, so a later change of the rules never
  -- rewrites hours that were already worked.
  required_break_minutes  integer not null default 0 check (required_break_minutes >= 0),
  break_deduction_minutes integer not null default 0 check (break_deduction_minutes >= 0),
  approved_by             uuid references public.profiles (id),
  corrected_by            uuid references public.profiles (id),
  correction_note         text,
  created_at              timestamptz not null default now(),
  constraint entry_times_valid check (clock_out > clock_in),
  constraint correction_has_note
    check (corrected_by is null or char_length(trim(correction_note)) >= 3),
  constraint entries_do_not_overlap
    exclude using gist (user_id with =, tstzrange(clock_in, clock_out) with &&)
);

-- At most one running entry per person, even with two requests at once.
create unique index one_open_entry_per_user
  on public.time_entries (user_id) where clock_out is null;
create index time_entries_clock_in_idx on public.time_entries (clock_in desc);
create index time_entries_shift_idx on public.time_entries (shift_id);

-- Breaks -------------------------------------------------------------------
create table public.breaks (
  id            uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  start_at      timestamptz not null default now(),
  end_at        timestamptz,
  constraint break_times_valid check (end_at > start_at),
  constraint breaks_do_not_overlap
    exclude using gist (time_entry_id with =, tstzrange(start_at, end_at) with &&)
);

create unique index one_open_break_per_entry
  on public.breaks (time_entry_id) where end_at is null;

-- Break rules --------------------------------------------------------------
create table public.break_rules (
  id                     uuid primary key default gen_random_uuid(),
  min_work_minutes       integer not null unique check (min_work_minutes > 0),
  required_break_minutes integer not null check (required_break_minutes > 0)
);

insert into public.break_rules (min_work_minutes, required_break_minutes)
values (360, 30), (540, 45);

-- History of manager changes -------------------------------------------------
create table public.time_entry_changes (
  id            bigint generated always as identity primary key,
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  actor_id      uuid not null references public.profiles (id),
  action        text not null check (action in ('corrected', 'approved')),
  note          text,
  before        jsonb not null,
  after         jsonb not null,
  created_at    timestamptz not null default now()
);

create index time_entry_changes_entry_idx on public.time_entry_changes (time_entry_id);

-- Deny by default ----------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.shifts             enable row level security;
alter table public.time_entries       enable row level security;
alter table public.breaks             enable row level security;
alter table public.break_rules        enable row level security;
alter table public.time_entry_changes enable row level security;
