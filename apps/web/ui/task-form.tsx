"use client";

import { useActionState, useState } from "react";
import { createTask } from "@/server/actions";

const example = "Prepara un informe de una jornada ficticia de fútbol. Organiza los partidos por horario e indica los datos que la mesa editorial debería verificar.";

export function TaskForm({ agentId, initialRequestId }: { agentId: string; initialRequestId: string }) {
  const [requestId] = useState(initialRequestId);
  const [brief, setBrief] = useState("");
  const [state, submit, pending] = useActionState(createTask, {});

  return (
    <form action={submit} className="task-form">
      <input name="agentId" type="hidden" value={agentId} />
      <input name="requestId" type="hidden" value={requestId} />
      <label htmlFor="brief">Instrucciones del encargo</label>
      <textarea id="brief" name="brief" rows={5} value={brief} required minLength={12} maxLength={2000}
        placeholder="Describe qué necesitas y en qué formato."
        onChange={(event) => setBrief(event.currentTarget.value)} />
      <label className="routine-toggle task-automation">
        <input name="automaticReview" type="checkbox" /> Revisión y envío automáticos (simulados)
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <div className="form-buttons">
        <button className="primary" disabled={pending}>
          {pending ? "Guardando…" : "Crear encargo"}
        </button>
        <button className="example" type="button" disabled={pending || brief === example}
          onClick={() => setBrief(example)}>Usar ejemplo</button>
      </div>
    </form>
  );
}
