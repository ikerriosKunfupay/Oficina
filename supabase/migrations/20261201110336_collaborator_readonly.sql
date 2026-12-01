do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'oficina_consulta') then
    create role oficina_consulta nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
  end if;
end;
$$;

create schema oficina_lectura;
revoke all on schema oficina_lectura from public, anon, authenticated;
grant usage on schema oficina_lectura to oficina_consulta;

create table oficina_private.reader_workspaces (
  login_role name primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index reader_workspaces_workspace_idx on oficina_private.reader_workspaces (workspace_id);
revoke all on oficina_private.reader_workspaces from public, anon, authenticated, oficina_consulta;

create view oficina_lectura.oficina with (security_barrier = true) as
select w.id, w.name as nombre, w.timezone as zona_horaria
from public.workspaces w
join oficina_private.reader_workspaces reader
  on reader.workspace_id = w.id and reader.login_role = session_user;

create view oficina_lectura.agentes with (security_barrier = true) as
select a.id, a.name as nombre, a.nickname as mote, a.department as departamento, a.workflow_role as puesto
from public.agents a
join oficina_private.reader_workspaces reader
  on reader.workspace_id = a.workspace_id and reader.login_role = session_user;

create view oficina_lectura.encargos with (security_barrier = true) as
select t.id, t.agent_id as agente_id, t.brief as encargo, t.status as estado, t.created_at as creado_en
from public.tasks t
join oficina_private.reader_workspaces reader
  on reader.workspace_id = t.workspace_id and reader.login_role = session_user;

create view oficina_lectura.aportaciones with (security_barrier = true) as
select r.task_id as encargo_id, s.agent_id as agente_id, s.position as paso, s.status as estado,
  s.result_body as aportacion, s.completed_at as finalizado_en
from public.run_steps s
join public.runs r on r.workspace_id = s.workspace_id and r.id = s.run_id
join oficina_private.reader_workspaces reader
  on reader.workspace_id = s.workspace_id and reader.login_role = session_user;

create view oficina_lectura.entregas with (security_barrier = true) as
select a.task_id as encargo_id, v.version, v.body as contenido, v.created_at as creado_en,
  review.decision as decision, review.created_at as revisado_en
from public.artifacts a
join public.artifact_versions v on v.workspace_id = a.workspace_id and v.artifact_id = a.id
left join public.artifact_reviews review
  on review.workspace_id = v.workspace_id and review.artifact_id = v.artifact_id and review.version = v.version
join oficina_private.reader_workspaces reader
  on reader.workspace_id = a.workspace_id and reader.login_role = session_user;

revoke all on oficina_lectura.oficina, oficina_lectura.agentes, oficina_lectura.encargos,
  oficina_lectura.aportaciones, oficina_lectura.entregas from public, anon, authenticated;
grant select on oficina_lectura.oficina, oficina_lectura.agentes, oficina_lectura.encargos,
  oficina_lectura.aportaciones, oficina_lectura.entregas to oficina_consulta;
