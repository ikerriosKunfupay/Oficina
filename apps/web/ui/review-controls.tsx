"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reviewDelivery } from "@/server/actions";

type Delivery = {
  taskId: string;
  version: number;
  status: string;
  body: string;
};

type Mode = "decide" | "edit" | "changes";

export function ReviewControls({ delivery }: { delivery: Delivery }) {
  const [mode, setMode] = useState<Mode>("decide");
  const editButton = useRef<HTMLButtonElement>(null);
  const changesButton = useRef<HTMLButtonElement>(null);

  function cancel() {
    const trigger = mode === "changes" ? changesButton : editButton;
    setMode("decide");
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return <ReviewForm key={mode}
    delivery={delivery}
    mode={mode}
    editButton={editButton}
    changesButton={changesButton}
    onEdit={() => setMode("edit")}
    onRequestChanges={() => setMode("changes")}
    onCancel={cancel}
  />;
}

function ReviewForm({
  delivery, mode, editButton, changesButton, onEdit, onRequestChanges, onCancel,
}: {
  delivery: Delivery;
  mode: Mode;
  editButton: React.RefObject<HTMLButtonElement | null>;
  changesButton: React.RefObject<HTMLButtonElement | null>;
  onEdit: () => void;
  onRequestChanges: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(reviewDelivery, {});
  const [text, setText] = useState(mode === "edit" ? delivery.body : "");
  const field = useRef<HTMLTextAreaElement>(null);
  const blocked = pending || state.stale;
  const reviewing = delivery.status === "review";

  useEffect(() => {
    field.current?.focus();
  }, []);

  return (
    <form className="review-controls" action={submit}>
      <input type="hidden" name="taskId" value={delivery.taskId} />
      <input type="hidden" name="version" value={delivery.version} />
      <input type="hidden" name="status" value={delivery.status} />

      {mode === "decide" ? <div className="review-buttons">
        {reviewing && <>
          <button className="primary" name="intent" value="approve" disabled={blocked}>
            {pending ? "Aprobando…" : "Aprobar versión"}
          </button>
          <button className="secondary" type="button" ref={changesButton} onClick={onRequestChanges} disabled={blocked}>
            Pedir cambios
          </button>
        </>}
        <button className={reviewing ? "example" : "secondary"} type="button" ref={editButton} onClick={onEdit} disabled={blocked}>
          {delivery.status === "approved" ? "Editar versión" : "Editar borrador"}
        </button>
      </div> : <>
        <label htmlFor="review-text">{mode === "edit" ? "Texto del borrador" : "Cambios que necesitas"}</label>
        <textarea id="review-text" ref={field} name="text" value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          required minLength={mode === "changes" ? 3 : 1}
          maxLength={mode === "changes" ? 1000 : 5000}
          rows={mode === "changes" ? 3 : 8}
          readOnly={pending}
        />
        {mode === "edit" && delivery.status === "approved" &&
          <p className="review-help">La nueva versión quedará pendiente de aprobación.</p>}
        <div className="review-buttons">
          <button className="primary"
            name="intent" value={mode === "edit" ? "save" : "request_changes"}
            disabled={blocked || (mode === "edit" && text.trim() === delivery.body.trim())}
          >
            {mode === "edit"
              ? pending ? "Guardando…" : "Guardar nueva versión"
              : pending ? "Guardando…" : "Registrar cambios solicitados"}
          </button>
          <button className="secondary" type="button" onClick={onCancel} disabled={pending}>Cancelar</button>
        </div>
      </>}

      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.stale && <button className="example" type="button" onClick={() => router.refresh()}>
        Cargar versión actual
      </button>}
    </form>
  );
}
