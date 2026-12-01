-- Identidades ficticias para desarrollo local.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', account.id::uuid, 'authenticated', 'authenticated',
  account.email, extensions.crypt('Oficina-demo-2026', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('20000000-0000-4000-8000-000000000001', 'editor@oficina.test'),
  ('20000000-0000-4000-8000-000000000002', 'lector@oficina.test'),
  ('20000000-0000-4000-8000-000000000003', 'editor@otra-oficina.test')
) as account(id, email);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now()
from auth.users
where id in ('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003');

insert into public.workspaces (id, name) values
  ('10000000-0000-4000-8000-000000000001', 'Mesa editorial'),
  ('10000000-0000-4000-8000-000000000002', 'Segunda oficina');

insert into public.memberships (workspace_id, user_id, role) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'operator'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'reader'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', 'operator');

insert into public.agents (workspace_id, id, name, department, description, workflow_role) values
  ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
   'Analista', 'Datos deportivos', 'Prepara informes de jornada y señala los datos que la mesa editorial debe verificar.', 'analyst'),
  ('10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002',
   'Analista externo', 'Datos', 'Agente de una organización separada para verificar el aislamiento.', 'analyst');

insert into public.agent_versions (workspace_id, agent_id, version, instructions)
select workspace_id, id, 1, 'Organiza el encargo en un borrador editorial y señala qué datos quedan por verificar.'
from public.agents;

select oficina_private.add_workflow_team(id) from public.workspaces;
