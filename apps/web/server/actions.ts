"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { demoEnabled, serverClient } from "./supabase";
import { uuidPattern, type FormState, type ReviewState } from "@/lib/tasks";

export async function signIn(_previous: FormState, values: FormData): Promise<FormState> {
  const demo = values.get("access") === "demo";
  if (demo && !demoEnabled()) return { error: "El acceso de prueba no está disponible." };

  const email = demo ? "editor@oficina.test" : String(values.get("email") ?? "").trim();
  const password = demo ? "Oficina-demo-2026" : String(values.get("password") ?? "");
  if (!email || !password) return { error: "Escribe el correo y la contraseña de tu cuenta." };

  const client = await serverClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "No se pudo iniciar sesión. Revisa el correo y la contraseña." };
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  const client = await serverClient();
  await client.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function createTask(_previous: FormState, values: FormData): Promise<FormState> {
  const brief = String(values.get("brief") ?? "").trim();
  const requestId = String(values.get("requestId") ?? "");
  const agentId = String(values.get("agentId") ?? "");
  if (brief.length < 12 || brief.length > 2000) {
    return { error: "Escribe un encargo de entre 12 y 2.000 caracteres." };
  }
  if (!uuidPattern.test(requestId) || !uuidPattern.test(agentId)) {
    return { error: "Actualiza la página y vuelve a intentar el encargo." };
  }

  const client = await serverClient();
  const { data } = await client.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const { data: taskId, error } = await client.rpc("create_office_task", {
    p_request_id: requestId,
    p_agent_id: agentId,
    p_brief: brief,
    p_automatic_review: values.get("automaticReview") === "on",
  });
  if (error?.code === "42501") return { error: "Tu cuenta no tiene acceso para crear este encargo." };
  if (error?.code === "23505") return { error: "Ya existe un encargo para este intento. Actualiza la página." };
  if (error || !taskId) return { error: "No se pudo confirmar el encargo. Puedes volver a intentarlo." };

  revalidatePath("/");
  redirect(`/?agent=${agentId}&task=${taskId}#plano`);
}

export async function reviewDelivery(_previous: ReviewState, values: FormData): Promise<ReviewState> {
  const taskId = String(values.get("taskId") ?? "");
  const version = Number(values.get("version"));
  const status = String(values.get("status") ?? "");
  const action = String(values.get("intent") ?? "");
  const text = String(values.get("text") ?? "").trim();

  if (!uuidPattern.test(taskId) || !Number.isInteger(version) || version < 1 || version >= 2147483647
    || !["approve", "request_changes", "save"].includes(action)) {
    return { error: "Actualiza la página para volver a abrir la entrega." };
  }
  if (action === "save" && (!text || text.length > 5000)) {
    return { error: "Escribe un borrador de entre 1 y 5.000 caracteres." };
  }
  if (action === "request_changes" && (text.length < 3 || text.length > 1000)) {
    return { error: "Indica los cambios en un comentario de entre 3 y 1.000 caracteres." };
  }

  const client = await serverClient();
  const { data } = await client.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const { error } = await client.rpc("review_office_delivery", {
    p_task_id: taskId,
    p_version: version,
    p_status: status,
    p_action: action,
    ...(action === "approve" ? {} : { p_text: text }),
  });
  if (error?.code === "42501") return { error: "Tu cuenta no tiene acceso para revisar esta entrega." };
  if (error?.code === "PT409") return { error: "La entrega ha cambiado. Carga la versión actual.", stale: true };
  if (error?.code === "22023") return { error: "Revisa el texto y comprueba que hayas cambiado el borrador." };
  if (error) return { error: "No se pudo confirmar la acción. Puedes volver a intentarlo." };

  revalidatePath("/");
  return {};
}

export async function saveAgentNickname(_previous: FormState, values: FormData): Promise<FormState> {
  const agentId = String(values.get("agentId") ?? "");
  const nickname = values.get("intent") === "remove" ? "" : String(values.get("nickname") ?? "").trim();
  if (!uuidPattern.test(agentId)) return { error: "Vuelve a abrir la ficha del agente." };
  if (Array.from(nickname).length > 32 || /\p{Cc}/u.test(nickname)) {
    return { error: "Escribe un mote de hasta 32 caracteres." };
  }

  const client = await serverClient();
  const { data: session } = await client.auth.getClaims();
  if (!session?.claims?.sub) redirect("/login");

  const { data, error } = await client.from("agents").update({ nickname: nickname || null })
    .eq("id", agentId).select("id").maybeSingle();
  if (error) return { error: "No se pudo guardar el mote. Vuelve a intentarlo." };
  if (!data) return { error: "Tu cuenta no tiene acceso para cambiar el mote de este agente." };

  revalidatePath("/");
  return {};
}
