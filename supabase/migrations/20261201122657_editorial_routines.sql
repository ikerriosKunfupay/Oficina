create table public.office_routines (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id),
  local_time time(0) not null check (local_time < time '24:00'),
  brief text not null check (char_length(btrim(brief)) between 12 and 2000),
  enabled boolean not null default false,
  planned_since timestamptz not null default statement_timestamp(),
  unique (workspace_id, id)
);

alter table public.office_routines enable row level security;
revoke all on public.office_routines from public, anon, authenticated;
grant select on public.office_routines to authenticated;

create policy office_routines_members on public.office_routines for select to authenticated
using (workspace_id in (
  select workspace_id from public.memberships where user_id = (select auth.uid())
));

alter table public.tasks
  add column routine_id uuid,
  add column routine_day date,
  add column routine_scheduled_for timestamptz,
  add constraint tasks_routine_workspace_fk foreign key (workspace_id, routine_id)
    references public.office_routines(workspace_id, id),
  add constraint tasks_routine_schedule_check check (
    (routine_day is null and routine_scheduled_for is null)
    or (routine_id is not null and routine_day is not null and routine_scheduled_for is not null)
  );

create unique index tasks_routine_day_idx on public.tasks (routine_id, routine_day)
where routine_day is not null;

create index tasks_routine_recent_idx on public.tasks (workspace_id, created_at desc, id desc, routine_id)
where routine_id is not null;

create function oficina_private.save_routine(
  p_workspace_id uuid, p_local_time time, p_brief text, p_enabled boolean
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  routine_id uuid;
begin
  if not exists (
    select 1 from public.memberships
    where workspace_id = p_workspace_id and user_id = (select auth.uid()) and role = 'operator'
  ) then
    raise exception 'Routine unavailable' using errcode = '42501';
  end if;

  insert into public.office_routines as routine (workspace_id, local_time, brief, enabled)
  values (p_workspace_id, p_local_time, btrim(p_brief), p_enabled)
  on conflict (workspace_id) do update set
    local_time = excluded.local_time,
    brief = excluded.brief,
    enabled = excluded.enabled,
    planned_since = case
      when routine.local_time is distinct from excluded.local_time
        or routine.enabled is distinct from excluded.enabled then statement_timestamp()
      else routine.planned_since
    end
  returning id into routine_id;
  return routine_id;
end;
$$;

create function oficina_private.insert_routine_task(
  p_routine public.office_routines, p_id uuid, p_actor uuid, p_day date, p_scheduled_for timestamptz
)
returns uuid language sql set search_path = '' as $$
  insert into public.tasks (
    id, workspace_id, agent_id, agent_version, created_by, brief, routine_id, routine_day, routine_scheduled_for
  )
  select p_id, p_routine.workspace_id, a.id, v.version, p_actor, p_routine.brief,
    p_routine.id, p_day, p_scheduled_for
  from public.agents a
  join public.agent_versions v on v.workspace_id = a.workspace_id and v.agent_id = a.id
  where a.workspace_id = p_routine.workspace_id and a.workflow_role = 'analyst'
  order by v.version desc
  limit 1
  on conflict do nothing
  returning id;
$$;

create function oficina_private.run_routine(p_routine_id uuid, p_request_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  routine public.office_routines;
  task_id uuid;
begin
  select r.* into routine from public.office_routines r
  where r.id = p_routine_id and exists (
    select 1 from public.memberships m
    where m.workspace_id = r.workspace_id and m.user_id = actor and m.role = 'operator'
  )
  for share;
  if not found then
    raise exception 'Routine unavailable' using errcode = '42501';
  end if;

  task_id := oficina_private.insert_routine_task(routine, p_request_id, actor, null, null);
  if task_id is not null then
    return task_id;
  end if;

  select t.id into task_id from public.tasks t
  where t.id = p_request_id and t.routine_id = routine.id and t.workspace_id = routine.workspace_id
    and t.created_by = actor and t.routine_day is null;
  if task_id is null then
    raise exception 'Routine task unavailable' using errcode = 'PT409';
  end if;
  return task_id;
end;
$$;

create function oficina_private.enqueue_due_routines()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  due record;
  instant timestamptz := statement_timestamp();
  enqueued integer := 0;
begin
  for due in
    select r as routine, d.local_day, t.scheduled_for
    from public.office_routines r
    join public.workspaces w on w.id = r.workspace_id
    cross join lateral (select (instant at time zone w.timezone)::date as local_day) d
    cross join lateral (select (d.local_day + r.local_time) at time zone w.timezone as scheduled_for) t
    where r.enabled and t.scheduled_for between r.planned_since and instant
      and not exists (
        select 1 from public.tasks task where task.routine_id = r.id and task.routine_day = d.local_day
      )
    order by t.scheduled_for, r.id
    limit 32
    for update of r skip locked
  loop
    if oficina_private.insert_routine_task(
      due.routine, gen_random_uuid(), null, due.local_day, due.scheduled_for
    ) is not null then
      enqueued := enqueued + 1;
    end if;
  end loop;
  return enqueued;
end;
$$;

create function public.save_office_routine(
  p_workspace_id uuid, p_local_time time, p_brief text, p_enabled boolean
)
returns uuid language sql set search_path = '' as $$
  select oficina_private.save_routine(p_workspace_id, p_local_time, p_brief, p_enabled);
$$;

create function public.run_office_routine(p_routine_id uuid, p_request_id uuid)
returns uuid language sql set search_path = '' as $$
  select oficina_private.run_routine(p_routine_id, p_request_id);
$$;

create function public.enqueue_due_office_routines()
returns integer language sql set search_path = '' as $$
  select oficina_private.enqueue_due_routines();
$$;

revoke all on function oficina_private.save_routine(uuid, time, text, boolean),
  public.save_office_routine(uuid, time, text, boolean), oficina_private.run_routine(uuid, uuid),
  public.run_office_routine(uuid, uuid), oficina_private.insert_routine_task(public.office_routines, uuid, uuid, date, timestamptz),
  oficina_private.enqueue_due_routines(), public.enqueue_due_office_routines()
from public, anon, authenticated, service_role;

grant execute on function oficina_private.save_routine(uuid, time, text, boolean),
  public.save_office_routine(uuid, time, text, boolean), oficina_private.run_routine(uuid, uuid),
  public.run_office_routine(uuid, uuid) to authenticated;
grant execute on function oficina_private.enqueue_due_routines(), public.enqueue_due_office_routines() to service_role;
