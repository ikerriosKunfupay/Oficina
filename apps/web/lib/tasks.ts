export type FormState = { error?: string };
export type ReviewState = FormState & { stale?: boolean };

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const taskStatus: Record<string, { label: string; tone: string }> = {
  queued: { label: "En cola", tone: "waiting" },
  running: { label: "En curso", tone: "waiting" },
  review: { label: "Para revisar", tone: "ready" },
  changes_requested: { label: "Cambios solicitados", tone: "waiting" },
  approved: { label: "Aprobado", tone: "approved" },
  failed: { label: "Fallido", tone: "failed" },
};

export const stepLabels: Record<string, string> = {
  idle: "Disponible",
  waiting: "En espera",
  queued: "En cola",
  running: "Trabajando",
  completed: "Entregado",
  failed: "Error",
};

export function isPending(status: string) {
  return status === "queued" || status === "running";
}
