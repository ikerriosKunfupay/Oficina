begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(16);

insert into public.workspaces (id, name, timezone)
values ('50000000-0000-4000-8000-000000000001', 'Prueba de rutinas', 'UTC');

insert into public.memberships (workspace_id, user_id, role) values
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'operator'),
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'reader');

insert into public.agents (workspace_id, id, name, department, description, workflow_role)
values ('50000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002',
  'Analista de prueba', 'Datos', 'Analiza el encargo de prueba.', 'analyst');

insert into public.agent_versions (workspace_id, agent_id, version, instructions)
values ('50000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002',
  1, 'Verifica las fuentes de prueba.');

do $$
begin
  perform oficina_private.add_workflow_team('50000000-0000-4000-8000-000000000001');
end;
$$;

set local role authenticated;
set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.save_office_routine('50000000-0000-4000-8000-000000000001', time '07:00',
    'Prepara el resumen ficticio de la jornada.', false)$$,
  'El operador configura la rutina');

select is(
  public.run_office_routine((select id from public.office_routines
    where workspace_id = '50000000-0000-4000-8000-000000000001'), '50000000-0000-4000-8000-000000000003'),
  '50000000-0000-4000-8000-000000000003'::uuid, 'La ejecución manual se permite en pausa');

select is(
  public.run_office_routine((select id from public.office_routines
    where workspace_id = '50000000-0000-4000-8000-000000000001'), '50000000-0000-4000-8000-000000000003'),
  '50000000-0000-4000-8000-000000000003'::uuid, 'Repetir la solicitud manual devuelve el mismo encargo');

select is((select count(*) from public.tasks where workspace_id = '50000000-0000-4000-8000-000000000001'
  and routine_id is not null and routine_day is null), 1::bigint, 'Solo hay un encargo manual');

select lives_ok(
  $$select public.save_office_routine('50000000-0000-4000-8000-000000000001', time '07:00',
    'Prepara el resumen ficticio de la jornada.', false, true)$$,
  'El operador puede activar la revisión y el envío automáticos en la rutina');

do $$
begin
  perform set_config('oficina.test_routine_id', (select id::text from public.office_routines
    where workspace_id = '50000000-0000-4000-8000-000000000001'), true);
end;
$$;

set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000002';
select throws_ok(
  $$select public.save_office_routine('50000000-0000-4000-8000-000000000001', time '07:00',
    'Prepara el resumen ficticio de la jornada.', true)$$,
  '42501', 'Routine unavailable', 'El lector carece de permisos de configuración');
select throws_ok(
  $$select public.enqueue_due_office_routines()$$, '42501',
  'permission denied for function enqueue_due_office_routines', 'Solo el worker ejecuta el programador');

set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000003';
select is((select count(*) from public.office_routines where workspace_id = '50000000-0000-4000-8000-000000000001'),
  0::bigint, 'La rutina está aislada por oficina');
select throws_ok(
  $$select public.run_office_routine(current_setting('oficina.test_routine_id')::uuid, gen_random_uuid())$$,
  '42501', 'Routine unavailable', 'Una rutina no visible no puede ejecutarse');

reset role;
update public.office_routines set local_time = time '00:00', planned_since = now() - interval '1 day'
where workspace_id = '50000000-0000-4000-8000-000000000001';

set local role service_role;
select lives_ok($$select public.enqueue_due_office_routines()$$, 'El worker puede consultar las rutinas');
reset role;
select is((select count(*) from public.tasks where workspace_id = '50000000-0000-4000-8000-000000000001'
  and routine_day is not null), 0::bigint, 'La rutina en pausa no se encola');

update public.office_routines set enabled = true
where workspace_id = '50000000-0000-4000-8000-000000000001';

set local role service_role;
select lives_ok($$select public.enqueue_due_office_routines()$$, 'El worker encola la rutina activa');
select lives_ok($$select public.enqueue_due_office_routines()$$, 'El worker puede repetir la consulta');
reset role;

select is((select count(*) from public.tasks where workspace_id = '50000000-0000-4000-8000-000000000001'
  and routine_day = (now() at time zone 'UTC')::date), 1::bigint, 'Solo hay una ocurrencia por fecha local');
select is((select automatic_review from public.tasks where workspace_id = '50000000-0000-4000-8000-000000000001'
  and routine_day = (now() at time zone 'UTC')::date), true, 'La ocurrencia programada hereda el flujo automático');
select is((select count(*) from public.run_steps s join public.runs r on s.run_id = r.id
  join public.tasks t on t.id = r.task_id
  where t.workspace_id = '50000000-0000-4000-8000-000000000001' and t.routine_day is not null),
  3::bigint, 'El encargo automático usa la cadena existente');

select * from finish();
rollback;
