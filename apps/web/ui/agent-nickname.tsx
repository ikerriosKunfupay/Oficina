"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/tasks";
import { saveAgentNickname } from "@/server/actions";

export function AgentNickname({ id, nickname }: { id: string; nickname: string | null }) {
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setEditing(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return <div className="nickname-editor">
    {editing
      ? <NicknameForm id={id} nickname={nickname} onClose={close} />
      : <button type="button" ref={trigger} className="example" onClick={() => setEditing(true)}>
        {nickname ? "Cambiar mote" : "Poner mote"}
      </button>}
  </div>;
}

function NicknameForm({ id, nickname, onClose }: {
  id: string;
  nickname: string | null;
  onClose: () => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [state, submit, pending] = useActionState(async (previous: FormState, formData: FormData) => {
    const result = await saveAgentNickname(previous, formData);
    if (!result.error) onClose();
    return result;
  }, {});

  useEffect(() => {
    field.current?.focus();
  }, []);

  return <form className="nickname-form" action={submit}>
    <input type="hidden" name="agentId" value={id} />
    <label htmlFor="agent-nickname">Mote</label>
    <input id="agent-nickname" name="nickname" ref={field} defaultValue={nickname ?? ""}
      maxLength={32} placeholder="Ej. Lince" autoComplete="off" disabled={pending} />
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <div className="review-buttons">
      <button className="primary" name="intent" value="save" disabled={pending}>
        {pending ? "Guardando…" : "Guardar mote"}
      </button>
      {nickname && <button className="example" name="intent" value="remove" disabled={pending}>Quitar mote</button>}
      <button className="secondary" type="button" onClick={onClose} disabled={pending}>Cancelar</button>
    </div>
  </form>;
}
