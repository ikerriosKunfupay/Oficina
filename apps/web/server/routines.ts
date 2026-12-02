"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { officeHref } from "@/lib/office-day";
import { uuidPattern, type FormState } from "@/lib/tasks";
import { serverClient } from "./supabase";

type RoutineState = FormState & { saved?: boolean };

export async function saveRoutine(_previous: RoutineState, values: FormData): Promise<RoutineState> {
  const workspaceId = String(values.get("workspaceId") ?? "");
  const localTime = String(values.get("localTime") ?? "");
  const brief = String(values.get("routineBrief") ?? "").trim();
  if (!uuidPattern.test(workspaceId) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(localTime)) {
    return { error: "Elige una hora válida para la rutina." };
  }
  if (brief.length < 12 || brief.length > 2000) {
    return { error: "Escribe un encargo habitual de entre 12 y 2.000 caracteres." };
  }

  const client = await serverClient();
  const { data: session } = await client.auth.getClaims();
  if (!session?.claims?.sub) redirect("/login");

  const { error } = await client.rpc("save_office_routine", {
    p_workspace_id: workspaceId,
    p_local_time: localTime,
    p_brief: brief,
    p_enabled: values.get("enabled") === "on",
    p_automatic_review: values.get("automaticReview") === "on",
  });
  if (error?.code === "42501") return { error: "Tu cuenta no tiene acceso para configurar esta rutina." };
  if (error) return { error: "No se pudo guardar la rutina. Vuelve a intentarlo." };
  revalidatePath("/");
  return { saved: true };
}

export async function runRoutine(_previous: FormState, values: FormData): Promise<FormState> {
  const routineId = String(values.get("routineId") ?? "");
  const requestId = String(values.get("requestId") ?? "");
  if (!uuidPattern.test(routineId) || !uuidPattern.test(requestId)) {
    return { error: "Vuelve a abrir la rutina para ejecutarla." };
  }

  const client = await serverClient();
  const { data: session } = await client.auth.getClaims();
  if (!session?.claims?.sub) redirect("/login");

  const { data: taskId, error } = await client.rpc("run_office_routine", {
    p_routine_id: routineId,
    p_request_id: requestId,
  });
  if (error?.code === "42501") return { error: "Tu cuenta no tiene acceso para ejecutar esta rutina." };
  if (error || !taskId) return { error: "No se pudo crear el encargo de la rutina." };
  revalidatePath("/");
  redirect(officeHref({ taskId, anchor: "plano" }));
}
