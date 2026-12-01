alter table public.agents add column workflow_role text
  check (workflow_role in ('analyst', 'editor', 'reviewer'));

update public.agents
set workflow_role = 'analyst'
where id in (
  select distinct on (workspace_id) id from public.agents
  order by workspace_id, (name = 'Analista') desc, id
);
create unique index agents_workflow_role_idx on public.agents (workspace_id, workflow_role)
  where workflow_role is not null;

create function oficina_private.add_workflow_team(p_workspace_id uuid)
returns void language sql set search_path = '' as $$
  insert into public.agents (workspace_id, name, department, description, workflow_role)
  values
    (p_workspace_id, 'Editor', 'Editorial', 'Convierte el análisis en un borrador editorial fácil de revisar.', 'editor'),
    (p_workspace_id, 'Revisor', 'Control de calidad', 'Comprueba que el borrador cumpla el encargo y señala los datos pendientes.', 'reviewer')
  on conflict (workspace_id, workflow_role) where workflow_role is not null do nothing;

  insert into public.agent_versions (workspace_id, agent_id, version, instructions)
  select a.workspace_id, a.id, 1,
    case a.workflow_role
      when 'editor' then 'Redacta el borrador a partir del análisis que te pasa el Analista. Conserva los hechos y las dudas del informe.'
      else 'Revisa el borrador del Editor contra el encargo. Corrige el texto y señala qué queda por verificar antes de la revisión humana.'
    end
  from public.agents a
  where a.workspace_id = p_workspace_id and a.workflow_role in ('editor', 'reviewer')
    and not exists (select 1 from public.agent_versions v where v.workspace_id = a.workspace_id and v.agent_id = a.id)
  on conflict do nothing;
$$;
revoke all on function oficina_private.add_workflow_team(uuid) from public, anon, authenticated, service_role;
select oficina_private.add_workflow_team(id) from public.workspaces;

alter table public.runs add constraint runs_workspace_id_id_key unique (workspace_id, id);

create table public.run_steps (
  workspace_id uuid not null,
  run_id uuid not null,
  position integer not null check (position > 0),
  agent_id uuid not null,
  agent_version integer not null,
  workflow_role text not null check (workflow_role in ('analyst', 'editor', 'reviewer')),
  status text not null check (status in ('waiting', 'queued', 'running', 'completed', 'failed')),
  attempts integer not null default 0,
  started_at timestamptz,
  completed_at timestamptz,
  result_body text check (char_length(btrim(result_body)) between 1 and 5000),
  provider text check (provider in ('simulated', 'openai')),
  model text,
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  primary key (workspace_id, run_id, position),
  foreign key (workspace_id, run_id) references public.runs(workspace_id, id),
  foreign key (workspace_id, agent_id, agent_version) references public.agent_versions(workspace_id, agent_id, version)
);
create index run_steps_agent_idx on public.run_steps (workspace_id, agent_id, agent_version);
alter table public.run_steps enable row level security;
revoke all on public.run_steps from public, anon, authenticated;
grant select on public.run_steps to authenticated;
grant select (id, workspace_id, task_id) on public.runs to authenticated;

create policy runs_members on public.runs for select to authenticated
using (workspace_id in (
  select workspace_id from public.memberships where user_id = (select auth.uid())
));
create policy run_steps_members on public.run_steps for select to authenticated
using (workspace_id in (
  select workspace_id from public.memberships where user_id = (select auth.uid())
));

create function oficina_private.prepare_run_steps(
  p_workspace_id uuid, p_run_id uuid, p_agent_id uuid, p_agent_version integer
)
returns void language sql set search_path = '' as $$
  insert into public.run_steps (workspace_id, run_id, position, agent_id, agent_version, workflow_role, status)
  select p_workspace_id, p_run_id, row_number() over (order by handoff.ordinal),
    handoff.agent_id, handoff.version, handoff.workflow_role,
    case when handoff.ordinal = 1 then 'queued' else 'waiting' end
  from (
    select a.id as agent_id, p_agent_version as version, coalesce(a.workflow_role, 'analyst') as workflow_role, 1 as ordinal
    from public.agents a
    where a.workspace_id = p_workspace_id and a.id = p_agent_id

    union all

    select a.id, config.version, a.workflow_role, case a.workflow_role when 'editor' then 2 else 3 end
    from public.agents a
    cross join lateral (
      select v.version from public.agent_versions v
      where v.workspace_id = a.workspace_id and v.agent_id = a.id
      order by v.version desc limit 1
    ) config
    join public.agents entry on entry.workspace_id = a.workspace_id and entry.id = p_agent_id
    where a.workspace_id = p_workspace_id and a.id <> p_agent_id
      and (a.workflow_role = 'reviewer' or (a.workflow_role = 'editor' and coalesce(entry.workflow_role, 'analyst') = 'analyst'))
  ) handoff;
$$;
revoke all on function oficina_private.prepare_run_steps(uuid, uuid, uuid, integer)
  from public, anon, authenticated, service_role;

select oficina_private.prepare_run_steps(r.workspace_id, r.id, t.agent_id, t.agent_version)
from public.runs r join public.tasks t on t.workspace_id = r.workspace_id and t.id = r.task_id
where r.status in ('queued', 'running');

create or replace function oficina_private.enqueue_task()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  new_run_id uuid := gen_random_uuid();
  new_message_id bigint;
begin
  select pgmq.send('oficina_runs', jsonb_build_object('run_id', new_run_id)) into new_message_id;
  insert into public.runs (id, workspace_id, task_id, queue_message_id)
    values (new_run_id, new.workspace_id, new.id, new_message_id);
  perform oficina_private.prepare_run_steps(new.workspace_id, new_run_id, new.agent_id, new.agent_version);
  return new;
end;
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
  where id = claimed.task_id and workspace_id = claimed.workspace_id returning brief into task_brief;

  select a.name, v.instructions into agent_name, agent_instructions
  from public.agents a join public.agent_versions v
    on v.workspace_id = a.workspace_id and v.agent_id = a.id
  where a.workspace_id = step.workspace_id and a.id = step.agent_id and v.version = step.agent_version;
  select s.result_body into prior_body from public.run_steps s
  where s.workspace_id = claimed.workspace_id and s.run_id = claimed.id and s.position = step.position - 1;

  return jsonb_build_object(
    'runId', claimed.id, 'lease', lease, 'brief', task_brief, 'agentName', agent_name,
    'instructions', agent_instructions, 'role', step.workflow_role, 'priorBody', prior_body
  );
end;
$$;

create function oficina_private.finish_step(
  p_run_id uuid, p_lease uuid, p_body text, p_provider text, p_model text,
  p_input_tokens integer, p_output_tokens integer
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  active_run public.runs%rowtype;
  next_position integer;
  next_message bigint;
  new_artifact_id uuid;
begin
  select r.* into active_run from public.runs r
  where r.id = p_run_id and r.status = 'running' and r.lease_token = p_lease and r.lease_until > now()
  for update;
  if not found then return false; end if;

  update public.run_steps s
  set status = 'completed', result_body = p_body, completed_at = now(),
    provider = p_provider, model = p_model, input_tokens = p_input_tokens, output_tokens = p_output_tokens
  where s.workspace_id = active_run.workspace_id and s.run_id = active_run.id and s.status = 'running';
  if not found then return false; end if;

  select min(s.position) into next_position from public.run_steps s
  where s.workspace_id = active_run.workspace_id and s.run_id = active_run.id and s.status = 'waiting';
  if next_position is not null then
    select pgmq.send('oficina_runs', jsonb_build_object('run_id', active_run.id)) into next_message;
    update public.run_steps s set status = 'queued'
    where s.workspace_id = active_run.workspace_id and s.run_id = active_run.id and s.position = next_position;
    update public.runs set status = 'queued', queue_message_id = next_message, lease_token = null, lease_until = null
    where id = p_run_id;
  else
    insert into public.artifacts (workspace_id, task_id) values (active_run.workspace_id, active_run.task_id)
    returning id into new_artifact_id;
    insert into public.artifact_versions (workspace_id, artifact_id, version, body)
    values (active_run.workspace_id, new_artifact_id, 1, p_body);
    update public.runs set status = 'completed', finished_at = now(), lease_token = null, lease_until = null
    where id = p_run_id;
    update public.tasks set status = 'review' where id = active_run.task_id and workspace_id = active_run.workspace_id;
  end if;

  perform pgmq.delete('oficina_runs', active_run.queue_message_id);
  return true;
end;
$$;

create function public.finish_office_step(
  p_run_id uuid, p_lease uuid, p_body text, p_provider text, p_model text default null,
  p_input_tokens integer default null, p_output_tokens integer default null
)
returns boolean language sql security invoker set search_path = '' as $$
  select oficina_private.finish_step(p_run_id, p_lease, p_body, p_provider, p_model, p_input_tokens, p_output_tokens);
$$;

revoke all on function oficina_private.finish_step(uuid, uuid, text, text, text, integer, integer),
  public.finish_office_step(uuid, uuid, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function oficina_private.finish_step(uuid, uuid, text, text, text, integer, integer),
  public.finish_office_step(uuid, uuid, text, text, text, integer, integer) to service_role;
drop function public.finish_office_run(uuid, uuid, text);
drop function oficina_private.finish_run(uuid, uuid, text);
