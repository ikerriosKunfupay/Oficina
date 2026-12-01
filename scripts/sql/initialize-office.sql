begin;

insert into public.workspaces (id, name, timezone)
values ('10000000-0000-4000-8000-000000000001', 'Mesa editorial', 'Europe/Madrid')
on conflict (id) do nothing;

insert into public.agents (workspace_id, id, name, department, description, workflow_role)
values (
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'Analista', 'Datos deportivos',
  'Prepara informes de jornada y señala los datos que la mesa editorial debe verificar.', 'analyst'
)
on conflict (id) do nothing;

insert into public.agent_versions (workspace_id, agent_id, version, instructions)
values (
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001', 1,
  'Organiza el encargo en un borrador editorial y señala qué datos quedan por verificar.'
)
on conflict (workspace_id, agent_id, version) do nothing;

select oficina_private.add_workflow_team('10000000-0000-4000-8000-000000000001');

commit;
