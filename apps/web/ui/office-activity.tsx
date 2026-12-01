import Link from "next/link";
import { officeHref } from "@/lib/office-day";

export type OfficeEvent = {
  key: string;
  type: "task" | "delivery";
  at: string;
  taskId: string;
  agentId?: string;
  title: string;
  detail?: string;
};

const activityNames = {
  task: "Nuevo encargo",
  delivery: "Aportación",
};

export function OfficeActivity({ events, day, timeZone }: {
  events: OfficeEvent[];
  day: string;
  timeZone: string;
}) {
  const clock = new Intl.DateTimeFormat("es-ES", { timeZone, timeStyle: "short" });

  return (
    <section className="office-activity" id="actividad" aria-labelledby="office-activity-title">
      <h2 id="office-activity-title">Actividad reciente</h2>
      {events.length ? <ul>
        {events.map((event) => (
          <li key={event.key}>
            <Link href={officeHref({ day, taskId: event.taskId, agentId: event.agentId, anchor: event.type === "task" ? "plano" : "agente" })}>
              <span className={`activity-dot ${event.type}`} aria-hidden="true" />
              <span className="activity-copy">
                <span className="activity-kind">{activityNames[event.type]}</span>
                <strong title={event.title}>{event.title}</strong>
                {event.detail && <span>{event.detail}</span>}
              </span>
              <time dateTime={event.at}>{clock.format(new Date(event.at))}</time>
            </Link>
          </li>
        ))}
      </ul> : <p className="workflow-note">Esta fecha todavía no tiene actividad.</p>}
    </section>
  );
}
