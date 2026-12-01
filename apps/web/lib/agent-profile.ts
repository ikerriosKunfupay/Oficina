export const agentProfileViews = {
  entregas: "Entregas",
  encargos: "Encargos",
  registro: "Registro",
  instrucciones: "Instrucciones",
} as const;

export type AgentProfileView = keyof typeof agentProfileViews;

export function agentProfileHref(agentId: string, { view, page, day, taskId }: {
  view?: AgentProfileView;
  page?: number;
  day?: string;
  taskId?: string;
} = {}) {
  const search = new URLSearchParams();
  if (view && view !== "entregas") search.set("vista", view);
  if (page && page > 1) search.set("pagina", String(page));
  if (day) search.set("date", day);
  if (taskId) search.set("task", taskId);
  return `/agentes/${agentId}${search.size ? `?${search}` : ""}`;
}
