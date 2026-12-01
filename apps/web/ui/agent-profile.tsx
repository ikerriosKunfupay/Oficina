import Link from "next/link";
import { agentProfileHref, agentProfileViews, type AgentProfileView } from "@/lib/agent-profile";
import { dayInZone, officeHref } from "@/lib/office-day";
import { stepLabels, taskStatus } from "@/lib/tasks";
import type { AgentHistoryEntry, loadAgentProfile } from "@/server/agent-profile";
import { DraftContent } from "./draft-content";
import styles from "./agent-profile.module.css";

type Detail = Awaited<ReturnType<typeof loadAgentProfile>>;
type History = Extract<Detail, { kind: "history" }>;

const emptyHistory = {
  entregas: "Este agente todavía no tiene aportaciones completadas.",
  encargos: "Este agente todavía no ha participado en un encargo.",
  registro: "Todavía no hay pasos registrados para este agente.",
} as const;

function HistoryCard({ entry, detail, clock }: { entry: AgentHistoryEntry; detail: History; clock: Intl.DateTimeFormat }) {
  const { step, previous, next } = entry;
  const { agent, workspace, view, names } = detail;
  const openedTask = officeHref({
    day: dayInZone(new Date(entry.created_at), workspace.timezone),
    agentId: agent.id, taskId: entry.id, anchor: view === "entregas" ? "agente" : "plano",
  });
  const entryDate = view === "entregas" ? (step?.completed_at ?? entry.created_at) : entry.created_at;
  const badge = step ? stepLabels[step.status] : taskStatus[entry.status].label;
  const source = entry.routine_id
    ? (entry.routine_day ? "Rutina programada" : "Rutina manual")
    : "Encargo manual";
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <h3><Link href={openedTask}>{entry.brief}</Link></h3>
        <span className="status" data-step={step?.status}>{badge}</span>
      </div>
      <p className={styles.meta}><time dateTime={entryDate}>{clock.format(new Date(entryDate))}</time> · {source}</p>
      {view === "encargos" && !step && <p className={styles.meta}>Encargo anterior al registro por agente.</p>}
      {view === "entregas" && step?.result_body && <>
        <div className={styles.handoff}>
          <span>{previous ? `Recibió de ${names.get(previous.agent_id) ?? "otro agente"}` : "Inició el encargo"}</span>
          <span>{next ? `Pasó a ${names.get(next.agent_id) ?? "otro agente"}` : "Dejó lista la entrega para revisión"}</span>
        </div>
        {previous?.result_body && <details className={styles.expand}>
          <summary>Ver aportación recibida</summary>
          <DraftContent body={previous.result_body} />
        </details>}
        <details className={styles.expand}>
          <summary>Ver aportación entregada</summary>
          <DraftContent body={step.result_body} />
        </details>
      </>}
      {view === "registro" && step && <dl className={styles.facts}>
        <div><dt>Instrucciones</dt><dd>Versión {step.agent_version}</dd></div>
        <div><dt>Intentos</dt><dd>{step.attempts}</dd></div>
        {step.started_at && <div><dt>Inicio</dt><dd><time dateTime={step.started_at}>{clock.format(new Date(step.started_at))}</time></dd></div>}
        {step.completed_at && <div><dt>Fin</dt><dd><time dateTime={step.completed_at}>{clock.format(new Date(step.completed_at))}</time></dd></div>}
        {step.provider && <div><dt>Proveedor</dt><dd>{step.provider === "simulated" ? "Simulador" : step.provider}</dd></div>}
      </dl>}
    </article>
  );
}

export function AgentProfile({ detail }: { detail: Detail }) {
  const { agent, workspace, view, page, day, taskId, nextPage } = detail;
  const context = { day, taskId };
  const clock = new Intl.DateTimeFormat("es-ES", {
    timeZone: workspace.timezone, dateStyle: "medium", timeStyle: view === "registro" ? "medium" : "short",
  });
  const back = officeHref({ ...context, agentId: agent.id, anchor: "agente" });
  return (
    <main className={styles.profile} id="contenido">
      <Link href={back} className={styles.back}>← Volver al plano</Link>
      <header className={styles.header}>
        <p className={styles.department}>{workspace.name} / {agent.department}</p>
        <div className={styles.identity}>
          <span className={`initial ${agent.workflow_role ?? ""} ${styles.initial}`} aria-hidden="true">
            {Array.from(agent.nickname || agent.name)[0]}
          </span>
          <div>
            <h1>{agent.name}</h1>
            {agent.nickname && <p className={styles.nickname}>{agent.nickname}</p>}
          </div>
        </div>
        <p className={styles.description}>{agent.description}</p>
      </header>
      <nav className={styles.tabs} aria-label="Secciones de la ficha">
        {Object.entries(agentProfileViews).map(([id, label]) => (
          <Link key={id} href={agentProfileHref(agent.id, { ...context, view: id as AgentProfileView })}
            aria-current={id === view ? "page" : undefined} prefetch={false}>{label}</Link>
        ))}
      </nav>
      <section aria-labelledby="profile-section">
        <h2 className={styles.sectionTitle} id="profile-section">{agentProfileViews[view]}</h2>
        {detail.kind === "instructions" ? (
          detail.versions.length ? <ul className={styles.list}>
            {detail.versions.map(({ version, instructions }, index) => (
              <li key={version} className={styles.card}>
                <details open={page === 1 && index === 0} className={styles.instructions}>
                  <summary>Versión {version}{page === 1 && index === 0 && <span>Vigente</span>}</summary>
                  <p>{instructions}</p>
                </details>
              </li>
            ))}
          </ul> : <p className={styles.empty}>{page > 1 ? "No hay más versiones." : "Este agente todavía no tiene instrucciones registradas."}</p>
        ) : detail.entries.length ? (
          <ul className={styles.list}>
            {detail.entries.map(entry => <li key={entry.id}><HistoryCard entry={entry} detail={detail} clock={clock} /></li>)}
          </ul>
        ) : (
          <p className={styles.empty}>{page > 1 ? "No hay más resultados." : emptyHistory[detail.view]}</p>
        )}
      </section>
      {(page > 1 || nextPage) && <nav aria-label="Páginas del historial" className={styles.pagination}>
        {page > 1 && <Link href={agentProfileHref(agent.id, { ...context, view, page: page - 1 })}>Anterior</Link>}
        <span>Página {page}</span>
        {nextPage && <Link href={agentProfileHref(agent.id, { ...context, view, page: page + 1 })}>Siguiente</Link>}
      </nav>}
    </main>
  );
}
