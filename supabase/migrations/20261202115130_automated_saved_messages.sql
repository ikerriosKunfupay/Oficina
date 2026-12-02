alter table public.tasks
  add column automatic_review boolean not null default false,
  add constraint tasks_automatic_review_check check (not automatic_review or status <> 'review');
alter table public.office_routines add column automatic_review boolean not null default false;
alter table public.artifact_reviews
  add column reviewer_agent_id uuid,
  add foreign key (workspace_id, reviewer_agent_id) references public.agents(workspace_id, id),
  add check (reviewer_agent_id is null or reviewer_id is null);
create index artifact_reviews_agent_idx on public.artifact_reviews (workspace_id, reviewer_agent_id)
  where reviewer_agent_id is not null;

create table public.saved_message_deliveries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  artifact_id uuid not null,
  version integer not null,
  created_at timestamptz not null default now(),
  simulated_at timestamptz,
  unique (workspace_id, artifact_id, version),
  foreign key (workspace_id, artifact_id, version)
    references public.artifact_reviews(workspace_id, artifact_id, version)
);
create index saved_message_deliveries_pending_idx on public.saved_message_deliveries (created_at, id)
  where simulated_at is null;
alter table public.saved_message_deliveries enable row level security;
revoke all on public.saved_message_deliveries from public, anon, authenticated;
grant select on public.saved_message_deliveries to authenticated;
create policy saved_message_deliveries_members on public.saved_message_deliveries for select to authenticated
using (workspace_id in (
  select workspace_id from public.memberships where user_id = (select auth.uid())
));
grant insert (automatic_review) on public.tasks to authenticated;

create function public.create_office_task(p_request_id uuid, p_agent_id uuid, p_brief text, p_automatic_review boolean)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  agent_workspace uuid;
  active_version integer;
  task_id uuid;
begin
  select a.workspace_id, av.version into agent_workspace, active_version
  from public.agents a
  join public.agent_versions av on av.agent_id = a.id and av.workspace_id = a.workspace_id
  join public.memberships m on m.workspace_id = a.workspace_id
    and m.user_id = (select auth.uid()) and m.role = 'operator'
  where a.id = p_agent_id
    and (not p_automatic_review or a.workflow_role = 'analyst')
  order by av.version desc
  limit 1;

  if not found then
    raise exception 'Agent unavailable' using errcode = '42501';
  end if;

  insert into public.tasks (id, workspace_id, agent_id, agent_version, brief, automatic_review)
  values (p_request_id, agent_workspace, p_agent_id, active_version, btrim(p_brief), p_automatic_review)
  on conflict (id) do nothing;

  select id into task_id from public.tasks
  where id = p_request_id and workspace_id = agent_workspace and agent_id = p_agent_id
    and created_by = (select auth.uid()) and brief = btrim(p_brief)
    and automatic_review = p_automatic_review;
  if task_id is null then
    raise exception 'Request already used' using errcode = '23505';
  end if;
  return task_id;
end;
$$;

create or replace function public.create_office_task(p_request_id uuid, p_agent_id uuid, p_brief text)
returns uuid language sql security invoker set search_path = '' as $$
  select public.create_office_task(p_request_id, p_agent_id, p_brief, false);
$$;

revoke all on function public.create_office_task(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.create_office_task(uuid, uuid, text, boolean) to authenticated;

create function oficina_private.save_routine(
  p_workspace_id uuid, p_local_time time, p_brief text, p_enabled boolean,
  p_automatic_review boolean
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

  insert into public.office_routines as routine (workspace_id, local_time, brief, enabled, automatic_review)
  values (p_workspace_id, p_local_time, btrim(p_brief), p_enabled, p_automatic_review)
  on conflict (workspace_id) do update set
    local_time = excluded.local_time,
    brief = excluded.brief,
    enabled = excluded.enabled,
    automatic_review = excluded.automatic_review,
    planned_since = case
      when routine.local_time is distinct from excluded.local_time
        or routine.enabled is distinct from excluded.enabled then statement_timestamp()
      else routine.planned_since
    end
  returning id into routine_id;
  return routine_id;
end;
$$;

create function public.save_office_routine(
  p_workspace_id uuid, p_local_time time, p_brief text, p_enabled boolean, p_automatic_review boolean
)
returns uuid language sql security invoker set search_path = '' as $$
  select oficina_private.save_routine(p_workspace_id, p_local_time, p_brief, p_enabled, p_automatic_review);
$$;

revoke all on function oficina_private.save_routine(uuid, time, text, boolean, boolean),
  public.save_office_routine(uuid, time, text, boolean, boolean) from public, anon, authenticated;
grant execute on function oficina_private.save_routine(uuid, time, text, boolean, boolean),
  public.save_office_routine(uuid, time, text, boolean, boolean) to authenticated;

create or replace function oficina_private.insert_routine_task(
  p_routine public.office_routines, p_id uuid, p_actor uuid, p_day date, p_scheduled_for timestamptz
)
returns uuid language sql set search_path = '' as $$
  insert into public.tasks (
    id, workspace_id, agent_id, agent_version, created_by, brief, routine_id, routine_day, routine_scheduled_for, automatic_review
  )
  select p_id, p_routine.workspace_id, a.id, v.version, p_actor, p_routine.brief,
    p_routine.id, p_day, p_scheduled_for, p_routine.automatic_review
  from public.agents a
  join public.agent_versions v on v.workspace_id = a.workspace_id and v.agent_id = a.id
  where a.workspace_id = p_routine.workspace_id and a.workflow_role = 'analyst'
  order by v.version desc
  limit 1
  on conflict do nothing
  returning id;
$$;

create or replace function oficina_private.claim_run()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  job record;
  claimed public.runs%rowtype;
  step public.run_steps%rowtype;
  lease uuid := gen_random_uuid();
  task_brief text;
  agent_name text;
  agent_instructions text;
  prior_body text;
  previous_draft text;
  automatic_review boolean;
begin
  select * into job from pgmq.read('oficina_runs', 60, 1);
  if not found then return null; end if;

  select r.* into claimed from public.runs r
  where r.queue_message_id = job.msg_id
    and (r.status = 'queued' or (r.status = 'running' and r.lease_until <= now()))
  for update;
  if not found then return null; end if;

  select s.* into step from public.run_steps s
  where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id
    and s.status in ('queued', 'running')
  order by s.position limit 1;

  if not found or job.read_ct > 3 then
    update public.run_steps s set status = 'failed', completed_at = now()
    where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id
      and s.status in ('queued', 'running');
    update public.runs set status = 'failed', finished_at = now(), lease_token = null, lease_until = null
    where id = claimed.id;
    update public.tasks set status = 'failed' where id = claimed.task_id and workspace_id = claimed.workspace_id;
    perform pgmq.delete('oficina_runs', job.msg_id);
    return null;
  end if;

  update public.runs
  set status = 'running', attempts = attempts + 1, lease_token = lease, lease_until = job.vt
  where id = claimed.id;
  update public.run_steps s set status = 'running', attempts = job.read_ct, started_at = coalesce(s.started_at, now())
  where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id and s.position = step.position;
  update public.tasks set status = 'running'
  where id = claimed.task_id and workspace_id = claimed.workspace_id returning brief, tasks.automatic_review into task_brief, automatic_review;

  select a.name, v.instructions into agent_name, agent_instructions
  from public.agents a join public.agent_versions v
    on v.workspace_id = a.workspace_id and v.agent_id = a.id
  where a.workspace_id = step.workspace_id and a.id = step.agent_id and v.version = step.agent_version;
  select s.result_body into prior_body from public.run_steps s
  where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id and s.position = step.position - 1;

  if automatic_review and step.workflow_role = 'editor' and step.position > 2 then
    select s.result_body into previous_draft from public.run_steps s
    where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id and s.position = step.position - 2;
  end if;

  return jsonb_build_object(
    'runId', claimed.id, 'lease', lease, 'brief', task_brief, 'agentName', agent_name,
    'instructions', agent_instructions, 'role', step.workflow_role, 'priorBody', prior_body,
    'automaticReview', automatic_review, 'previousDraft', previous_draft
  );
end;
$$;

create function oficina_private.finish_automatic_review(
  p_run_id uuid, p_lease uuid, p_decision text, p_note text
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  active_run public.runs%rowtype;
  reviewer public.run_steps%rowtype;
  editor public.run_steps%rowtype;
  delivery_id uuid;
  next_version integer;
  next_message bigint;
begin
  if p_decision is null or p_decision not in ('approved', 'changes_requested')
    or p_note is null or char_length(btrim(p_note)) not between 3 and 1000 then
    raise exception 'Invalid automatic review' using errcode = '22023';
  end if;

  select r.* into active_run from public.runs r
  join public.tasks t on t.workspace_id = r.workspace_id and t.id = r.task_id
  where r.id = p_run_id and r.status = 'running' and r.lease_token = p_lease and r.lease_until > now()
    and t.automatic_review
  for update of r;
  if not found then return false; end if;

  select s.* into reviewer from public.run_steps s
  where s.workspace_id = active_run.workspace_id and s.run_id = active_run.id
    and s.workflow_role = 'reviewer' and s.status = 'running';
  if not found then return false; end if;

  select s.* into editor from public.run_steps s
  where s.workspace_id = reviewer.workspace_id and s.run_id = reviewer.run_id
    and s.position = reviewer.position - 1 and s.workflow_role = 'editor'
    and s.status = 'completed' and s.agent_id <> reviewer.agent_id and s.result_body is not null;
  if not found then return false; end if;

  select id into delivery_id from public.artifacts
  where workspace_id = active_run.workspace_id and task_id = active_run.task_id;
  if delivery_id is null then
    insert into public.artifacts (workspace_id, task_id)
    values (active_run.workspace_id, active_run.task_id) returning id into delivery_id;
  end if;
  select coalesce(max(version), 0) + 1 into next_version from public.artifact_versions
  where workspace_id = active_run.workspace_id and artifact_id = delivery_id;

  insert into public.artifact_versions (workspace_id, artifact_id, version, body)
  values (active_run.workspace_id, delivery_id, next_version, editor.result_body);
  insert into public.artifact_reviews (workspace_id, artifact_id, version, decision, comment, reviewer_agent_id)
  values (active_run.workspace_id, delivery_id, next_version, p_decision,
    case when p_decision = 'changes_requested' then btrim(p_note) end, reviewer.agent_id);

  update public.run_steps set status = 'completed', result_body = btrim(p_note), completed_at = now(),
    provider = 'simulated'
  where workspace_id = reviewer.workspace_id and run_id = reviewer.run_id and position = reviewer.position;

  if p_decision = 'changes_requested' and next_version = 1 then
    insert into public.run_steps (workspace_id, run_id, position, agent_id, agent_version, workflow_role, status)
    values
      (reviewer.workspace_id, reviewer.run_id, reviewer.position + 1, editor.agent_id, editor.agent_version, 'editor', 'queued'),
      (reviewer.workspace_id, reviewer.run_id, reviewer.position + 2, reviewer.agent_id, reviewer.agent_version, 'reviewer', 'waiting');
    select pgmq.send('oficina_runs', jsonb_build_object('run_id', active_run.id)) into next_message;
    update public.runs set status = 'queued', queue_message_id = next_message, lease_token = null, lease_until = null
    where id = active_run.id;
    update public.tasks set status = 'queued' where workspace_id = active_run.workspace_id and id = active_run.task_id;
  else
    update public.runs set status = 'completed', finished_at = now(), lease_token = null, lease_until = null
    where id = active_run.id;
    update public.tasks set status = p_decision where workspace_id = active_run.workspace_id and id = active_run.task_id;
    if p_decision = 'approved' then
      insert into public.saved_message_deliveries (workspace_id, artifact_id, version)
      values (active_run.workspace_id, delivery_id, next_version);
    end if;
  end if;

  perform pgmq.delete('oficina_runs', active_run.queue_message_id);
  return true;
end;
$$;

create function public.finish_office_automatic_review(p_run_id uuid, p_lease uuid, p_decision text, p_note text)
returns boolean language sql security invoker set search_path = '' as $$
  select oficina_private.finish_automatic_review(p_run_id, p_lease, p_decision, p_note);
$$;

-- A simulated send has no external side effect, so its receipt can be recorded in the same transaction.
create function oficina_private.simulate_next_saved_message()
returns uuid language sql security definer set search_path = '' as $$
  update public.saved_message_deliveries set simulated_at = now()
  where id = (
    select id from public.saved_message_deliveries where simulated_at is null
    order by created_at, id limit 1 for update skip locked
  )
  returning id;
$$;

create function public.simulate_office_saved_message()
returns uuid language sql security invoker set search_path = '' as $$
  select oficina_private.simulate_next_saved_message();
$$;

revoke all on function oficina_private.finish_automatic_review(uuid, uuid, text, text),
  public.finish_office_automatic_review(uuid, uuid, text, text),
  oficina_private.simulate_next_saved_message(), public.simulate_office_saved_message()
from public, anon, authenticated;
grant execute on function oficina_private.finish_automatic_review(uuid, uuid, text, text),
  public.finish_office_automatic_review(uuid, uuid, text, text),
  oficina_private.simulate_next_saved_message(), public.simulate_office_saved_message()
to service_role;
