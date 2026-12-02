begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(18);

-- This transaction uses its own queue contents and rolls back after the assertions.
select pgmq.purge_queue('oficina_runs');
create temporary table review_job (payload jsonb not null);
grant select, insert, delete on review_job to service_role;

set local role authenticated;
set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000001';
select is(public.create_office_task(
  '51000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
  'Prepara el resumen ficticio de la jornada.', true
), '51000000-0000-4000-8000-000000000001'::uuid, 'El operador inicia el flujo automático');
select throws_ok(
  $$select public.finish_office_automatic_review(gen_random_uuid(), gen_random_uuid(), 'approved', 'Una decisión de prueba')$$,
  '42501', 'permission denied for function finish_office_automatic_review', 'El navegador no puede decidir por el agente'
);
select throws_ok(
  $$select public.simulate_office_saved_message()$$,
  '42501', 'permission denied for function simulate_office_saved_message', 'Solo el worker registra el despacho'
);

set local role service_role;
do $$
declare
  job jsonb;
begin
  job := public.claim_office_run();
  perform public.finish_office_step((job->>'runId')::uuid, (job->>'lease')::uuid, 'Análisis ficticio.', 'simulated');
  job := public.claim_office_run();
  perform public.finish_office_step((job->>'runId')::uuid, (job->>'lease')::uuid, 'Texto inicial con datos ficticios.', 'simulated');
  insert into review_job values (public.claim_office_run());
end;
$$;
select is((select payload->>'role' from review_job), 'reviewer', 'El siguiente turno es del Revisor');
select is((select payload->>'automaticReview' from review_job), 'true', 'El modo se conserva al reclamar el trabajo');
select is(public.finish_office_automatic_review(
  (select (payload->>'runId')::uuid from review_job), gen_random_uuid(), 'approved', 'Aprobación con otro bloqueo'
), false, 'Otra ejecución no puede aprobar con un bloqueo incorrecto');
select is(public.finish_office_automatic_review(
  (select (payload->>'runId')::uuid from review_job), (select (payload->>'lease')::uuid from review_job),
  'changes_requested', 'Añade la fuente del calendario simulado.'
), true, 'El Revisor devuelve la primera versión');
select is(public.simulate_office_saved_message(), null::uuid, 'La versión devuelta no entra en la cola de envíos');

delete from review_job;
insert into review_job values (public.claim_office_run());
select is((select payload->>'role' from review_job), 'editor', 'El Editor recibe la devolución');
select is((select payload->>'previousDraft' from review_job), 'Texto inicial con datos ficticios.', 'El Editor recibe el borrador anterior');
select is((select payload->>'priorBody' from review_job), 'Añade la fuente del calendario simulado.', 'El Editor recibe el motivo de la devolución');

do $$
declare
  job jsonb := (select payload from review_job);
begin
  perform public.finish_office_step(
    (job->>'runId')::uuid, (job->>'lease')::uuid, 'Texto corregido con su fuente ficticia.', 'simulated'
  );
  delete from review_job;
  insert into review_job values (public.claim_office_run());
end;
$$;
select is(public.finish_office_automatic_review(
  (select (payload->>'runId')::uuid from review_job), (select (payload->>'lease')::uuid from review_job),
  'approved', 'La nueva versión incluye su fuente.'
), true, 'El Revisor aprueba la nueva versión');
select is(public.finish_office_automatic_review(
  (select (payload->>'runId')::uuid from review_job), (select (payload->>'lease')::uuid from review_job),
  'approved', 'La nueva versión incluye su fuente.'
), false, 'Repetir la aprobación no encola otro envío');
select isnt(public.simulate_office_saved_message(), null::uuid, 'El Publicador confirma el despacho simulado');
select is(public.simulate_office_saved_message(), null::uuid, 'Otro intento no vuelve a confirmar el mismo despacho');

reset role;
select results_eq(
  $$select v.version, v.body, agent.workflow_role, review.decision
    from public.saved_message_deliveries d
    join public.artifacts a on a.workspace_id = d.workspace_id and a.id = d.artifact_id
    join public.artifact_versions v on (v.workspace_id, v.artifact_id, v.version) = (d.workspace_id, d.artifact_id, d.version)
    join public.artifact_reviews review on (review.workspace_id, review.artifact_id, review.version) = (d.workspace_id, d.artifact_id, d.version)
    join public.agents agent on agent.workspace_id = review.workspace_id and agent.id = review.reviewer_agent_id
    where a.task_id = '51000000-0000-4000-8000-000000000001' and d.simulated_at is not null$$,
  $$values (2, 'Texto corregido con su fuente ficticia.'::text, 'reviewer'::text, 'approved'::text)$$,
  'El registro corresponde al texto exacto de la versión aprobada por el Revisor'
);

set local role authenticated;
select is((select count(*) from public.saved_message_deliveries d join public.artifacts a
  on a.workspace_id = d.workspace_id and a.id = d.artifact_id
  where a.task_id = '51000000-0000-4000-8000-000000000001'),
  1::bigint, 'El operador ve la confirmación de su oficina');
set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000003';
select is((select count(*) from public.saved_message_deliveries), 0::bigint, 'Otra oficina no ve la confirmación');

select * from finish();
rollback;
