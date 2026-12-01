create extension if not exists pgmq;
create schema oficina_private;
revoke all on schema oficina_private from public, anon, authenticated;
grant usage on schema oficina_private to service_role;
select pgmq.create('oficina_runs');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'Europe/Madrid'
);

create table public.memberships (
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('operator', 'reader')),
  primary key (workspace_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id, workspace_id);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  name text not null,
  department text not null,
  description text not null,
  unique (workspace_id, id)
);

create table public.agent_versions (
  workspace_id uuid not null,
  agent_id uuid not null,
  version integer not null check (version > 0),
  instructions text not null,
  primary key (workspace_id, agent_id, version),
  foreign key (workspace_id, agent_id) references public.agents(workspace_id, id)
);

create table public.tasks (
  id uuid primary key,
  workspace_id uuid not null,
  agent_id uuid not null,
  agent_version integer not null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  brief text not null check (char_length(btrim(brief)) between 12 and 2000),
  status text not null default 'queued' check (status in ('queued', 'running', 'review', 'failed')),
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, agent_id, agent_version)
    references public.agent_versions(workspace_id, agent_id, version)
);
create index tasks_agent_date_idx on public.tasks (workspace_id, agent_id, created_at desc, id desc);
create index tasks_created_by_idx on public.tasks (created_by);

create table public.runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  attempts integer not null default 0,
  queue_message_id bigint not null unique,
  lease_token uuid,
  lease_until timestamptz,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (workspace_id, task_id),
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id)
);

create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, task_id),
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id)
);

create table public.artifact_versions (
  workspace_id uuid not null,
  artifact_id uuid not null,
  version integer not null check (version > 0),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  primary key (workspace_id, artifact_id, version),
  foreign key (workspace_id, artifact_id) references public.artifacts(workspace_id, id)
);

alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.agents enable row level security;
alter table public.agent_versions enable row level security;
alter table public.tasks enable row level security;
alter table public.runs enable row level security;
alter table public.artifacts enable row level security;
alter table public.artifact_versions enable row level security;

revoke all on public.workspaces, public.memberships, public.agents, public.agent_versions,
  public.tasks, public.runs, public.artifacts, public.artifact_versions from anon, authenticated;
grant select on public.workspaces, public.memberships, public.agents, public.agent_versions,
  public.tasks, public.artifacts, public.artifact_versions to authenticated;
grant insert (id, workspace_id, agent_id, agent_version, brief) on public.tasks to authenticated;

create policy memberships_self on public.memberships for select to authenticated
using (user_id = (select auth.uid()));

create policy workspace_members on public.workspaces for select to authenticated
using (id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create policy agents_members on public.agents for select to authenticated
using (workspace_id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create policy agent_versions_members on public.agent_versions for select to authenticated
using (workspace_id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create policy tasks_members on public.tasks for select to authenticated
using (workspace_id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create policy tasks_operator_insert on public.tasks for insert to authenticated
with check (
  created_by = (select auth.uid())
  and workspace_id in (select workspace_id from public.memberships
    where user_id = (select auth.uid()) and role = 'operator')
);

create policy artifacts_members on public.artifacts for select to authenticated
using (workspace_id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create policy artifact_versions_members on public.artifact_versions for select to authenticated
using (workspace_id in (select workspace_id from public.memberships where user_id = (select auth.uid())));

create function oficina_private.enqueue_task()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  new_run_id uuid := gen_random_uuid();
  new_message_id bigint;
begin
  select pgmq.send('oficina_runs', jsonb_build_object('run_id', new_run_id)) into new_message_id;
  insert into public.runs (id, workspace_id, task_id, queue_message_id)
    values (new_run_id, new.workspace_id, new.id, new_message_id);
  return new;
end;
$$;

revoke all on function oficina_private.enqueue_task() from public, anon, authenticated, service_role;
create trigger enqueue_task after insert on public.tasks
for each row execute function oficina_private.enqueue_task();

create function public.create_office_task(p_request_id uuid, p_agent_id uuid, p_brief text)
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
  order by av.version desc
  limit 1;

  if not found then
    raise exception 'Agent unavailable' using errcode = '42501';
  end if;

  insert into public.tasks (id, workspace_id, agent_id, agent_version, brief)
  values (p_request_id, agent_workspace, p_agent_id, active_version, btrim(p_brief))
  on conflict (id) do nothing;

  select id into task_id from public.tasks
  where id = p_request_id and workspace_id = agent_workspace and agent_id = p_agent_id
    and created_by = (select auth.uid()) and brief = btrim(p_brief);
  if task_id is null then
    raise exception 'Request already used' using errcode = '23505';
  end if;
  return task_id;
end;
$$;

revoke all on function public.create_office_task(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.create_office_task(uuid, uuid, text) to authenticated;

create function oficina_private.claim_run()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  job record;
  claimed public.runs%rowtype;
  lease uuid := gen_random_uuid();
  task_brief text;
  agent_name text;
begin
  select * into job from pgmq.read('oficina_runs', 30, 1);
  if not found then return null; end if;

  if job.read_ct > 3 then
    update public.runs r set status = 'failed', finished_at = now(), lease_token = null, lease_until = null
    where r.queue_message_id = job.msg_id and r.status in ('queued', 'running')
    returning * into claimed;
    if found then
      update public.tasks set status = 'failed' where id = claimed.task_id and workspace_id = claimed.workspace_id;
    end if;
    perform pgmq.delete('oficina_runs', job.msg_id);
    return null;
  end if;

  update public.runs r
  set status = 'running', attempts = job.read_ct, lease_token = lease, lease_until = job.vt
  where r.queue_message_id = job.msg_id
    and (r.status = 'queued' or (r.status = 'running' and r.lease_until <= now()))
  returning * into claimed;
  if not found then return null; end if;

  update public.tasks set status = 'running'
  where id = claimed.task_id and workspace_id = claimed.workspace_id
  returning brief, (select name from public.agents where id = agent_id) into task_brief, agent_name;
  return jsonb_build_object('runId', claimed.id, 'lease', lease, 'brief', task_brief, 'agentName', agent_name);
end;
$$;

create function oficina_private.finish_run(p_run_id uuid, p_lease uuid, p_body text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  finished public.runs%rowtype;
  new_artifact_id uuid;
begin
  update public.runs
  set status = 'completed', finished_at = now(), lease_token = null, lease_until = null
  where id = p_run_id and status = 'running' and lease_token = p_lease and lease_until > now()
  returning * into finished;
  if not found then return false; end if;

  insert into public.artifacts (workspace_id, task_id)
  values (finished.workspace_id, finished.task_id) returning id into new_artifact_id;
  insert into public.artifact_versions (workspace_id, artifact_id, version, body)
  values (finished.workspace_id, new_artifact_id, 1, p_body);
  update public.tasks set status = 'review' where id = finished.task_id and workspace_id = finished.workspace_id;
  perform pgmq.delete('oficina_runs', finished.queue_message_id);
  return true;
end;
$$;

create function public.claim_office_run()
returns jsonb language sql security invoker set search_path = '' as $$
  select oficina_private.claim_run();
$$;

create function public.finish_office_run(p_run_id uuid, p_lease uuid, p_body text)
returns boolean language sql security invoker set search_path = '' as $$
  select oficina_private.finish_run(p_run_id, p_lease, p_body);
$$;

revoke all on function oficina_private.claim_run(), oficina_private.finish_run(uuid, uuid, text),
  public.claim_office_run(), public.finish_office_run(uuid, uuid, text) from public, anon, authenticated;
grant execute on function oficina_private.claim_run(), oficina_private.finish_run(uuid, uuid, text),
  public.claim_office_run(), public.finish_office_run(uuid, uuid, text) to service_role;
