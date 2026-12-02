"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { officeHref } from "@/lib/office-day";
import { taskStatus } from "@/lib/tasks";
import { runRoutine, saveRoutine } from "@/server/routines";

const defaultBrief = "Prepara un resumen de la jornada ficticia. Ordena el material y señala los datos que la mesa editorial debe comprobar.";

type Routine = { id: string; local_time: string; brief: string; enabled: boolean; automatic_review: boolean };
type RoutineTask = { id: string; agent_id: string; status: string };

function RunRoutineForm({ routineId, initialRequestId }: { routineId: string; initialRequestId: string }) {
  const [requestId] = useState(initialRequestId);
  const [state, submit, pending] = useActionState(runRoutine, {});
  return (
    <form action={submit}>
      <input type="hidden" name="routineId" value={routineId} />
      <input type="hidden" name="requestId" value={requestId} />
      <button className="example" disabled={pending}>{pending ? "Encolando…" : "Ejecutar ahora"}</button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}

export function OfficeRoutine({ workspaceId, routine, recentTask, canEdit, day, timeZone, requestId, openedTaskId }: {
  workspaceId: string;
  routine: Routine | null;
  recentTask: RoutineTask | null;
  canEdit: boolean;
  day: string;
  timeZone: string;
  requestId: string;
  openedTaskId?: string;
}) {
  const [state, save, pending] = useActionState(saveRoutine, {});
  if (!canEdit && !routine) return null;

  const hour = routine?.local_time.slice(0, 5);
  const label = routine ? (routine.enabled ? `Activa · ${hour}` : `En pausa · ${hour}`) : "Por configurar";
  return (
    <section className="office-routine" id="rutina" aria-labelledby="office-routine-title">
      <div className="section-heading">
        <h2 id="office-routine-title">Rutina editorial</h2>
        <span className={routine?.enabled ? "routine-active" : "routine-state"}>{label}</span>
      </div>
      <p className="review-help">Resumen de jornada diario · {timeZone}</p>
      {recentTask && <p className="routine-recent" aria-live="polite">
        <Link href={officeHref({ day, taskId: recentTask.id, agentId: recentTask.agent_id, anchor: "plano" })}>
          Ver encargo de la fecha
        </Link>
        <span>{taskStatus[recentTask.status].label}</span>
      </p>}
      {canEdit && <>
        <form action={save} className="routine-form">
          <input type="hidden" name="workspaceId" value={workspaceId} />
          <div className="routine-options">
            <label>Hora diaria <input name="localTime" type="time" required defaultValue={hour ?? "07:00"} /></label>
            <label className="routine-toggle">
              <input name="enabled" type="checkbox" defaultChecked={routine?.enabled ?? false} /> Activar rutina
            </label>
            <label className="routine-toggle">
              <input name="automaticReview" type="checkbox" defaultChecked={routine?.automatic_review ?? false} />
              Revisión y envío automáticos (simulados)
            </label>
          </div>
          <label htmlFor="routine-brief">Encargo habitual</label>
          <textarea id="routine-brief" name="routineBrief" rows={3} required minLength={12} maxLength={2000}
            defaultValue={routine?.brief ?? defaultBrief} />
          <div className="form-buttons">
            <button className="primary" disabled={pending}>{pending ? "Guardando…" : "Guardar rutina"}</button>
            {state.saved && <small role="status">Rutina guardada.</small>}
          </div>
          {state.error && <p className="form-error" role="alert">{state.error}</p>}
        </form>
        {routine && <RunRoutineForm key={`${routine.id}:${openedTaskId ?? ""}`} routineId={routine.id}
          initialRequestId={requestId} />}
      </>}
    </section>
  );
}
