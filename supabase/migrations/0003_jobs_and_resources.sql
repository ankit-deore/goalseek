-- GoalSeek: split links into Jobs and Resources, add Resource boards.
-- Run this once in the Supabase SQL editor, after 0001 and 0002.
--
-- What it does:
--   1. Adds item kinds (job / resource / unsorted), job and resource statuses,
--      and the extra job fields (company, location, salary, follow-up...).
--   2. Adds boards for resources, with four starter boards per workspace.
--   3. Moves existing links: anything that was a job, or was marked Applied or
--      Interview, goes to Jobs. Everything else goes to the Unsorted tray on
--      Today, with its old category remembered as a suggested board.
--   4. Drops the old category and status columns.
--
-- It runs in one transaction, so if anything fails nothing changes.

begin;

-- ---------------------------------------------------------------------------
-- 1. New enums and columns
-- ---------------------------------------------------------------------------
create type public.item_kind as enum ('job', 'resource', 'unsorted');
create type public.job_status as enum ('to_apply', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn', 'ghosted');
create type public.resource_status as enum ('todo', 'in_progress', 'done');
create type public.work_mode as enum ('onsite', 'hybrid', 'remote');
create type public.job_priority as enum ('low', 'medium', 'high');

-- ---------------------------------------------------------------------------
-- 2. Boards
-- ---------------------------------------------------------------------------
create table public.boards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- Starter boards carry a key the link classifier can suggest
  -- (certification, project, meetup, reading). User boards leave it null.
  auto_key text,
  position integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, name)
);
create index boards_workspace_idx on public.boards (workspace_id, position);

alter table public.boards enable row level security;
create policy "members read boards" on public.boards
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "members add boards" on public.boards
  for insert to authenticated with check (public.is_workspace_member(workspace_id));
create policy "members update boards" on public.boards
  for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy "members delete boards" on public.boards
  for delete to authenticated using (public.is_workspace_member(workspace_id));

grant select, insert, update, delete on public.boards to authenticated;
grant all on public.boards to service_role;

-- Starter boards. Keep in sync with `starterBoards` in src/config/items.ts.
create or replace function public.create_starter_boards(ws uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.boards (workspace_id, name, auto_key, position)
  values
    (ws, 'Certifications', 'certification', 0),
    (ws, 'Projects', 'project', 1),
    (ws, 'Meetups & events', 'meetup', 2),
    (ws, 'Reading', 'reading', 3)
  on conflict (workspace_id, name) do nothing;
$$;
revoke execute on function public.create_starter_boards(uuid) from public, anon, authenticated;

create or replace function public.add_starter_boards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.create_starter_boards(new.id);
  return new;
end;
$$;

create trigger workspaces_add_starter_boards
after insert on public.workspaces
for each row execute function public.add_starter_boards();

select public.create_starter_boards(id) from public.workspaces;

-- ---------------------------------------------------------------------------
-- 3. Item columns
-- ---------------------------------------------------------------------------
alter table public.items
  add column kind public.item_kind not null default 'unsorted',
  add column job_status public.job_status not null default 'to_apply',
  add column resource_status public.resource_status not null default 'todo',
  add column board_id uuid,
  add column company text check (char_length(company) <= 120),
  add column location text check (char_length(location) <= 120),
  add column work_mode public.work_mode,
  add column salary text check (char_length(salary) <= 120),
  add column contact text check (char_length(contact) <= 300),
  add column applied_on date,
  add column next_step text check (char_length(next_step) <= 300),
  add column next_step_on date,
  add column priority public.job_priority;

-- A link's board must be in the same workspace. Deleting a board only
-- clears board_id (PostgreSQL 15+ column list on SET NULL).
alter table public.items
  add constraint items_board_fkey foreign key (workspace_id, board_id)
  references public.boards (workspace_id, id) on delete set null (board_id);

-- ---------------------------------------------------------------------------
-- 4. Move existing links
-- ---------------------------------------------------------------------------
update public.items
set kind = 'job',
    job_status = case status
      when 'applied' then 'applied'::public.job_status
      when 'interview' then 'interviewing'::public.job_status
      when 'rejected' then 'rejected'::public.job_status
      when 'skipped' then 'withdrawn'::public.job_status
      else 'to_apply'::public.job_status
    end,
    applied_on = case when status in ('applied', 'interview') then updated_at::date end
where category = 'job' or status in ('applied', 'interview');

-- Everything else stays Unsorted, with its old category as the suggested board.
update public.items i
set board_id = b.id
from public.boards b
where i.kind = 'unsorted'
  and b.workspace_id = i.workspace_id
  and b.auto_key = case i.category::text when 'resource' then 'reading' else i.category::text end;

-- ---------------------------------------------------------------------------
-- 5. Constraints, indexes and clean-up
-- ---------------------------------------------------------------------------
-- The same link may exist once as a Job and once as a Resource (a LinkedIn
-- post that has both an opening and something worth reading).
alter table public.items drop constraint items_workspace_id_normalized_url_key;
alter table public.items add constraint items_workspace_url_kind_key unique (workspace_id, normalized_url, kind);

drop index if exists public.items_workspace_status_idx;
alter table public.items drop column status;
alter table public.items drop column category;
drop type public.item_status;
drop type public.item_category;

create index items_workspace_kind_idx on public.items (workspace_id, kind);
create index items_board_idx on public.items (board_id) where board_id is not null;
create index items_next_step_idx on public.items (next_step_on) where next_step_on is not null;

commit;
