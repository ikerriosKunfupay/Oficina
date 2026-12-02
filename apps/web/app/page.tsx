import { randomUUID } from "node:crypto";
import Link from "next/link";
import { agentProfileHref } from "@/lib/agent-profile";
import { officeHref } from "@/lib/office-day";
import { loadOffice, type OfficeFilters } from "@/server/office";
import { isPending, taskStatus } from "@/lib/tasks";
import { signOut } from "@/server/actions";
import { AgentNickname } from "@/ui/agent-nickname";
import { DraftContent } from "@/ui/draft-content";
import { OfficeActivity, type OfficeEvent } from "@/ui/office-activity";
import { OfficeFloor } from "@/ui/office-floor";
import { OfficeRoutine } from "@/ui/office-routine";
import { OfficeTopbar } from "@/ui/office-topbar";
import { ReviewControls } from "@/ui/review-controls";
import { TaskForm } from "@/ui/task-form";
import { TaskRefresh } from "@/ui/task-refresh";

function Status({ status }: { status: string }) {
  const { label, tone } = taskStatus[status];
  return <span className={`status ${tone}`}><i aria-hidden="true" />{label}</span>;
}

export default async function Office({
  searchParams,
}: { searchParams: Promise<OfficeFilters> }) {
  const filters = await searchParams;
  const {
    workspace, timeZone, today, day, canEdit, agents, entryAgent, agent, tasks, taskCount,
    activitySteps, deliveryCount, routine, recentRoutineTask, selected,
  } = await loadOffice(filters);

  const departments = Map.groupBy(agents ?? [], (item) => item.department);
  const events: OfficeEvent[] = (tasks ?? []).map((task) => ({
    key: task.id, type: "task", at: task.created_at, taskId: task.id, agentId: task.agent_id, title: task.brief,
  }));
  for (const step of activitySteps ?? []) {
    if (!step.completed_at || !step.runs) continue;
    const author = agents?.find((item) => item.id === step.agent_id);
    if (!author) continue;
    events.push({
      key: `${step.run_id}:${step.position}`, type: "delivery", at: step.completed_at,
      taskId: step.runs.task_id, agentId: step.agent_id,
      title: author.nickname ?? author.name, detail: author.department,
    });
  }
  events.sort((left, right) => right.at.localeCompare(left.at));

  const [draft, ...olderVersions] = (selected?.artifacts?.artifact_versions ?? [])
    .toSorted((left, right) => right.version - left.version);
  const steps = (selected?.runs?.run_steps ?? []).toSorted((left, right) => right.position - left.position);
  const agentStep = steps.find((step) => step.agent_id === agent?.id);
  const decision = draft?.artifact_reviews;
  const reviewer = agents?.find((item) => item.id === decision?.reviewer_agent_id);
  const savedMessage = decision?.saved_message_deliveries;
  const formatDate = new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium", timeStyle: "short", timeZone,
  });
  const waiting = Boolean(tasks?.some((task) => isPending(task.status))
    || (selected && isPending(selected.status)) || (savedMessage && !savedMessage.simulated_at));

  return (
    <div className="office-layout">
      <a className="skip-office" href="#contenido">Saltar al panel</a>
      <OfficeTopbar day={day} today={today} name={workspace?.name ?? "Tu oficina"}
        agentCount={agents?.length ?? 0} taskCount={taskCount ?? 0} deliveryCount={deliveryCount ?? 0}
        canCreate={Boolean(entryAgent && canEdit)} />
      <aside className="rail" id="departamentos">
        {Boolean(agents?.length) && <nav aria-label="Departamentos" className="agent-nav">
          <h2>Departamentos</h2>
          {[...departments].map(([department, members]) => (
            <section key={department} className="department-group">
              <h3>{department}</h3>
              {members.map((item) => {
                const status = steps.find((step) => step.agent_id === item.id)?.status ?? "idle";
                return <Link key={item.id}
                  href={officeHref({ day, agentId: item.id, taskId: selected?.id, anchor: "agente" })}
                  aria-current={item.id === agent?.id ? "page" : undefined}>
                  <span className={`initial ${item.workflow_role ?? ""}`} aria-hidden="true">{Array.from(item.nickname || item.name)[0]}</span>
                  <span className="rail-agent-name">
                    {item.name}
                    {item.nickname && <small>{item.nickname}</small>}
                  </span>
                  <span className={`agent-status-dot ${status}`} aria-hidden="true" />
                </Link>;
              })}
            </section>
          ))}
        </nav>}
        <form action={signOut} className="rail-footer">
          <button type="submit">Cerrar sesión</button>
        </form>
      </aside>

      {agent && entryAgent ? <main className="workspace" id="contenido">
        <TaskRefresh waiting={waiting} watchingRoutine={day === today && routine?.enabled === true} />
        <h1 className="sr-only">{workspace?.name}</h1>
        <OfficeFloor agents={agents ?? []} steps={steps} selectedAgentId={agent.id} taskId={selected?.id} day={day}
          historic={Boolean(selected && !steps.length)}
          activity={<OfficeActivity events={events.slice(0, 12)} day={day} timeZone={timeZone} />} />
        <div className="office-workbench">
        <section className="agent-detail" id="agente" aria-labelledby="selected-agent-title">
          <div>
            <h2 id="selected-agent-title">{agent.name}</h2>
            {agent.nickname && <p className="agent-nickname">{agent.nickname}</p>}
            <p>{agent.description}</p>
          </div>
          <div className="agent-meta">
            <span className="department">{agent.department}</span>
            <Link className="example" href={agentProfileHref(agent.id, { day, taskId: selected?.id })}>Ver ficha</Link>
          </div>
          {canEdit && <AgentNickname key={agent.id} id={agent.id} nickname={agent.nickname} />}
          {agentStep?.result_body && <details className="agent-contribution">
            <summary>Aportación de {agent.name}</summary>
            {agentStep.provider === "simulated" && <p className="review-help">Resultado simulado</p>}
            <DraftContent body={agentStep.result_body} />
          </details>}
        </section>

        {workspace && <OfficeRoutine workspaceId={workspace.id} routine={routine} recentTask={recentRoutineTask}
          canEdit={canEdit} day={day} timeZone={timeZone} requestId={randomUUID()} openedTaskId={filters.task} />}

        <div className="work-grid">
          <section className="compose" id="nuevo-encargo" aria-labelledby="compose-title">
            <h2 id="compose-title">Nuevo encargo</h2>
            {canEdit
              ? <>
                <p className="entry-note">{entryAgent.name} inicia el flujo y pasa su trabajo al siguiente agente.</p>
                <TaskForm key={`${entryAgent.id}:${selected?.id ?? ""}`} agentId={entryAgent.id} initialRequestId={randomUUID()} />
              </>
              : <p className="read-only">Tu cuenta tiene acceso de solo lectura.</p>}
          </section>

          <section className="draft" id="entrega" aria-labelledby="draft-title">
            <div className="section-heading">
              <h2 id="draft-title">Entrega</h2>
              <span aria-live="polite">{selected && <Status status={selected.status} />}</span>
            </div>
            <div className="draft-paper" aria-live="polite">
              {draft ? <>
                <p className="version">{selected?.status !== "approved" && "Borrador · "}Versión {draft.version}</p>
                {decision && <div className={`review-decision ${decision.decision}`}>
                  <p>{decision.decision === "approved" ? "Aprobada" : "Cambios solicitados"}
                    {reviewer && ` por ${reviewer.name}`} el{" "}
                    <time dateTime={decision.created_at}>{formatDate.format(new Date(decision.created_at))}</time>
                  </p>
                  {decision.comment && <p>{decision.comment}</p>}
                </div>}
                <DraftContent body={draft.body} />
              </> : selected
                ? <p>{selected.status === "failed"
                  ? "La ejecución terminó con un error. Puedes crear otro encargo desde el formulario."
                  : "El borrador aparecerá aquí cuando el agente termine."}</p>
                : <p>Cuando crees un encargo, aquí aparecerá su borrador.</p>}
            </div>
            {savedMessage && <div className="review-decision approved" role="status">
              <p>{savedMessage.simulated_at ? "Envío simulado a Guardados completado" : "Envío simulado a Guardados en cola"}</p>
              <p>Publicador · Versión {draft.version}</p>
              {savedMessage.simulated_at && <p>Referencia de prueba {savedMessage.id}</p>}
            </div>}
            {draft && selected && canEdit && !selected.automatic_review && (
              <ReviewControls key={`${selected.id}:${draft.version}:${selected.status}`}
                delivery={{ taskId: selected.id, status: selected.status, version: draft.version, body: draft.body }} />
            )}
            {olderVersions.length > 0 && <details className="version-history">
              <summary>Versiones anteriores ({olderVersions.length})</summary>
              {olderVersions.map((version) => <details key={version.version}>
                <summary>Versión {version.version}
                  {version.artifact_reviews && ` · ${taskStatus[version.artifact_reviews.decision].label}`}
                </summary>
                {version.artifact_reviews?.comment && <p className="past-comment">{version.artifact_reviews.comment}</p>}
                <DraftContent body={version.body} />
              </details>)}
            </details>}
          </section>

          <section className="history" aria-labelledby="history-title">
            <h2 id="history-title">Encargos recientes</h2>
            {tasks?.length ? <ul>
              {tasks.map((task) => <li key={task.id}>
                <Link
                  href={officeHref({ day, agentId: agent.id, taskId: task.id, anchor: "plano" })}
                  aria-current={task.id === selected?.id ? "true" : undefined}
                >
                  <span className="task-summary">
                    <span className="task-brief">{task.brief}</span>
                    {task.routine_id && <small>{task.routine_day ? "Rutina programada" : "Rutina manual"}</small>}
                    <time dateTime={task.created_at}>{formatDate.format(new Date(task.created_at))}</time>
                  </span>
                  <Status status={task.status} />
                </Link>
              </li>)}
            </ul> : <p className="history-empty">Esta fecha todavía no tiene encargos.</p>}
          </section>
        </div>
        </div>
        <nav className="mobile-office-nav" aria-label="Navegación de la oficina">
          <a className="nav-plan" href="#plano"><i aria-hidden="true" />Plano</a>
          <a className="nav-agents" href="#departamentos"><i aria-hidden="true" />Agentes</a>
          <a className="nav-delivery" href="#entrega"><i aria-hidden="true" />Entregas</a>
          <a className="nav-log" href="#actividad"><i aria-hidden="true" />Actividad</a>
        </nav>
      </main> : <main className="workspace office-workbench" id="contenido">
        <header className="profile-header"><div>
          <h1>{workspace?.name ?? "Tu oficina"}</h1>
          <p>{workspace ? "Todavía no hay agentes asignados." : "Tu cuenta aún no pertenece a una oficina."}</p>
        </div></header>
      </main>}
    </div>
  );
}
