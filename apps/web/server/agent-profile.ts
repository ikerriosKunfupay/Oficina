import "server-only";
import { notFound, redirect } from "next/navigation";
import { agentProfileViews, type AgentProfileView } from "@/lib/agent-profile";
import { officeDay } from "@/lib/office-day";
import { uuidPattern } from "@/lib/tasks";
import type { Tables } from "./database.types";
import { serverClient } from "./supabase";

type ProfileFilters = {
  vista?: string | string[];
  pagina?: string | string[];
  date?: string | string[];
  task?: string | string[];
};

type ProfileStep = Pick<Tables<"run_steps">,
  "agent_id" | "agent_version" | "position" | "status" | "attempts" | "started_at" | "completed_at" | "provider"
> & { result_body?: string | null };

export type AgentHistoryEntry = Pick<Tables<"tasks">, "id" | "brief" | "status" | "created_at" | "routine_id" | "routine_day"> & {
  step: ProfileStep | undefined;
  previous: ProfileStep | undefined;
  next: ProfileStep | undefined;
};

const pageSize = 10;
const stepFields = "agent_id,agent_version,position,status,attempts,started_at,completed_at,provider";
const taskFields = "id,brief,status,created_at,routine_id,routine_day,participation:runs(run_steps!inner())";

export async function loadAgentProfile(agentId: string, filters: ProfileFilters) {
  if (!uuidPattern.test(agentId)) notFound();

  const client = await serverClient();
  const { data: session } = await client.auth.getClaims();
  if (!session?.claims?.sub) redirect("/login");

  const { data: agent, error: agentError } = await client.from("agents")
    .select("id,name,nickname,department,description,workflow_role,workspace_id,workspaces(name,timezone)")
    .eq("id", agentId).maybeSingle();
  if (agentError) throw new Error("No se pudo consultar la ficha.");
  if (!agent?.workspaces) notFound();

  const view: AgentProfileView = typeof filters.vista === "string" && Object.hasOwn(agentProfileViews, filters.vista)
    ? filters.vista as AgentProfileView
    : "entregas";
  const page = typeof filters.pagina === "string" && /^[1-9]\d{0,7}$/.test(filters.pagina)
    ? Number(filters.pagina)
    : 1;
  const day = officeDay(filters.date, "") || undefined;
  const taskId = typeof filters.task === "string" && uuidPattern.test(filters.task) ? filters.task : undefined;
  const from = (page - 1) * pageSize;
  const to = from + pageSize;
  const context = { agent, workspace: agent.workspaces, page, day, taskId };

  if (view === "instrucciones") {
    const { data, error } = await client.from("agent_versions").select("version,instructions")
      .eq("workspace_id", agent.workspace_id).eq("agent_id", agent.id)
      .order("version", { ascending: false }).range(from, to);
    if (error) throw new Error("No se pudieron consultar las instrucciones.");
    return { ...context, view, kind: "instructions" as const, versions: data.slice(0, pageSize), nextPage: data.length > pageSize };
  }

  const projection = view === "entregas"
    ? `${taskFields},execution:runs(run_steps(${stepFields},result_body))` as const
    : `${taskFields},execution:runs(run_steps(${stepFields}))` as const;
  const historyQuery = client.from("tasks").select(projection).eq("workspace_id", agent.workspace_id)
    .eq("participation.run_steps.agent_id", agent.id);
  if (view === "encargos") {
    historyQuery.or(`agent_id.eq.${agent.id},participation.not.is.null`);
  } else {
    historyQuery.not("participation", "is", null);
  }
  if (view === "entregas") {
    historyQuery.eq("participation.run_steps.status", "completed").not("participation.run_steps.result_body", "is", null);
  }

  const [history, peers] = await Promise.all([
    historyQuery.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to),
    client.from("agents").select("id,name,nickname").eq("workspace_id", agent.workspace_id),
  ]);
  if (history.error || peers.error) throw new Error("No se pudo consultar el historial del agente.");

  const entries: AgentHistoryEntry[] = history.data.slice(0, pageSize).map(({ execution, participation: _participation, ...task }) => {
    const steps: ProfileStep[] = (execution?.run_steps ?? []).toSorted((left, right) => left.position - right.position);
    const index = steps.findIndex(({ agent_id }) => agent_id === agent.id);
    return { ...task, step: steps[index], previous: steps[index - 1], next: index < 0 ? undefined : steps[index + 1] };
  });
  const names = new Map(peers.data.map(({ id, name, nickname }) => [id, nickname ? `${nickname} · ${name}` : name]));
  return { ...context, view, kind: "history" as const, entries, names, nextPage: history.data.length > pageSize };
}
