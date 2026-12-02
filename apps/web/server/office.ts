import "server-only";
import { redirect } from "next/navigation";
import { dayInZone, officeDay, officeDayBounds, officeHref } from "@/lib/office-day";
import { uuidPattern } from "@/lib/tasks";
import { serverClient } from "./supabase";

export type OfficeFilters = { agent?: string; task?: string; date?: string };

const taskFields = "id, agent_id, brief, status, created_at, routine_id, routine_day";
const reviewFields = "id, status, automatic_review, artifacts(artifact_versions(body, version, artifact_reviews(decision, comment, created_at, reviewer_agent_id, saved_message_deliveries(id, simulated_at)))), runs(id, run_steps(agent_id, position, status, result_body, provider))";

export async function loadOffice(filters: OfficeFilters) {
  const client = await serverClient();
  const { data: session } = await client.auth.getClaims();
  if (!session?.claims?.sub) redirect("/login");

  const { data: membership, error: membershipError } = await client
    .from("memberships").select("role, workspaces(id, name, timezone)").order("workspace_id").limit(1).maybeSingle();
  if (membershipError) throw new Error("No se pudo consultar la oficina.");

  const workspace = membership?.workspaces;
  const canEdit = membership?.role === "operator";
  const timeZone = workspace?.timezone ?? "Europe/Madrid";
  const today = dayInZone(new Date(), timeZone);
  const day = officeDay(filters.date, today);
  const { from, to } = officeDayBounds(day, timeZone);
  const [
    { data: agents, error: agentError },
    { data: tasks, count: taskCount, error: taskError },
    { data: activitySteps, count: deliveryCount, error: activityError },
    { data: routine, error: routineError },
    { data: recentRoutineTask, error: routineTaskError },
  ] = workspace ? await Promise.all([
    client.from("agents").select("id, name, nickname, department, description, workflow_role")
      .eq("workspace_id", workspace.id).order("name"),
    client.from("tasks").select(taskFields, { count: "exact" }).eq("workspace_id", workspace.id)
      .gte("created_at", from).lt("created_at", to)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(20),
    client.from("run_steps").select("run_id, position, agent_id, completed_at, runs(task_id)", { count: "exact" })
      .eq("workspace_id", workspace.id).eq("status", "completed").gte("completed_at", from).lt("completed_at", to)
      .order("completed_at", { ascending: false }).limit(14),
    client.from("office_routines").select("id, brief, local_time, enabled, automatic_review")
      .eq("workspace_id", workspace.id).maybeSingle(),
    client.from("tasks").select("id, agent_id, status").eq("workspace_id", workspace.id).not("routine_id", "is", null)
      .gte("created_at", from).lt("created_at", to)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle(),
  ]) : [
    { data: [], error: null }, { data: [], count: 0, error: null }, { data: [], count: 0, error: null },
    { data: null, error: null }, { data: null, error: null },
  ];
  if (agentError) throw new Error("No se pudieron consultar los agentes.");
  if (taskError) throw new Error("No se pudieron consultar los encargos.");
  if (activityError) throw new Error("No se pudo consultar la actividad de la oficina.");
  if (routineError || routineTaskError) throw new Error("No se pudo consultar la rutina editorial.");

  const entryAgent = agents?.find(({ workflow_role }) => workflow_role === "analyst") ?? agents?.[0];
  const agent = agents?.find(({ id }) => id === filters.agent) ?? entryAgent;

  const requestedTask = typeof filters.task === "string" && uuidPattern.test(filters.task) ? filters.task : undefined;
  const taskId = requestedTask ?? tasks?.[0]?.id;
  let selected = null;
  if (workspace && taskId) {
    const { data, error } = await client.from("tasks").select(reviewFields)
      .eq("workspace_id", workspace.id).eq("id", taskId).maybeSingle();
    if (error) throw new Error("No se pudo consultar la entrega.");
    if (!data && requestedTask) redirect(officeHref({ day, agentId: agent?.id }));
    selected = data;
  }

  return { workspace, timeZone, today, day, canEdit, agents, entryAgent, agent, tasks, taskCount,
    activitySteps, deliveryCount, routine, recentRoutineTask, selected };
}
