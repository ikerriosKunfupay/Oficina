import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
const apiKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = "Oficina-demo-2026";
const ownAgent = "30000000-0000-4000-8000-000000000001";
const foreignAgent = "30000000-0000-4000-8000-000000000002";

async function authenticate(request: APIRequestContext, email: string) {
  const response = await request.post(`${endpoint}/auth/v1/token?grant_type=password`, {
    headers: { apikey: apiKey! },
    data: { email, password },
  });
  expect(response.ok()).toBeTruthy();
  const { access_token } = await response.json();
  return { apikey: apiKey!, Authorization: `Bearer ${access_token}` };
}

test("un borrador se devuelve, se edita y se aprueba desde la entrega", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Entrar con cuenta de prueba" }).click();
  await expect(page.getByRole("heading", { name: "Analista", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Plano de la oficina" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Departamentos" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Actividad reciente" })).toBeVisible();

  await page.getByRole("button", { name: "Usar ejemplo" }).click();
  const brief = `Prepara el informe de la jornada ficticia ${randomUUID().slice(0, 8)}.`;
  await page.getByLabel("Instrucciones del encargo").fill(brief);
  await page.getByRole("button", { name: "Crear encargo" }).click();
  await expect(page).toHaveURL(/task=[0-9a-f-]{36}#plano$/);

  const workflow = page.getByRole("complementary", { name: "Flujo de trabajo" });
  await expect(workflow.getByText("Trabajando", { exact: true })).toBeVisible();
  const delivery = page.getByRole("region", { name: "Entrega", exact: true });
  await expect(delivery.getByText("Para revisar", { exact: true })).toBeVisible({ timeout: 12_000 });
  await expect(workflow.getByText("Entregado", { exact: true })).toHaveCount(3);
  await expect(delivery.getByText(brief, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Abrir puesto de Editor.*Entregado/ }).click();
  const editor = page.getByRole("region", { name: "Editor", exact: true });
  await expect(editor).toBeVisible();
  await editor.getByText("Aportación de Editor", { exact: true }).click();
  await expect(editor.getByRole("heading", { name: "Análisis de partida" })).toBeVisible();
  const officeUrl = page.url();
  await editor.getByRole("link", { name: "Ver ficha" }).click();
  await expect(page).toHaveURL(/\/agentes\/[0-9a-f-]{36}\?/);
  const sections = page.getByRole("navigation", { name: "Secciones de la ficha" });
  const assignment = page.getByRole("article").filter({ has: page.getByRole("heading", { name: brief, exact: true }) });
  await expect(assignment.getByText(/Recibió de .*Analista/)).toBeVisible();
  await expect(assignment.getByText(/Pasó a .*Revisor/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await assignment.getByText("Ver aportación recibida").click();
  await expect(assignment.getByRole("heading", { name: "Análisis de partida" })).toBeVisible();
  await sections.getByRole("link", { name: "Encargos", exact: true }).click();
  await expect(assignment.getByRole("heading", { name: brief })).toBeVisible();
  await sections.getByRole("link", { name: "Registro", exact: true }).click();
  await expect(assignment.getByText("Intentos", { exact: true })).toBeVisible();
  await expect(assignment.getByText("Simulador", { exact: true })).toBeVisible();
  await sections.getByRole("link", { name: "Instrucciones", exact: true }).click();
  await expect(page.getByText("Vigente", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Volver al plano/ }).click();
  await expect(page).toHaveURL(officeUrl);
  await page.reload();
  await expect(delivery.getByText("Borrador · Versión 1", { exact: true })).toBeVisible();
  await expect(delivery.getByText(brief, { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Encargos recientes" }).getByText(brief)).toBeVisible();

  const reason = "Incluye los horarios locales de la jornada.";
  await delivery.getByRole("button", { name: "Pedir cambios" }).click();
  await expect(delivery.getByLabel("Cambios que necesitas")).toBeFocused();
  await delivery.getByLabel("Cambios que necesitas").fill(reason);
  await delivery.getByRole("button", { name: "Registrar cambios solicitados" }).click();
  await expect(delivery.getByText("Cambios solicitados", { exact: true })).toBeVisible();
  await expect(delivery.getByText(reason)).toBeVisible();

  await delivery.getByRole("button", { name: "Editar borrador" }).click();
  const updated = "Jornada ficticia. Partido de muestra a las 18:00, hora local.";
  await delivery.getByLabel("Texto del borrador").fill(updated);
  await delivery.getByRole("button", { name: "Guardar nueva versión" }).click();
  await expect(delivery.getByText("Borrador · Versión 2")).toBeVisible();
  await expect(delivery.getByText(updated, { exact: true })).toBeVisible();
  await delivery.getByRole("button", { name: "Aprobar versión" }).click();
  await expect(delivery.getByText("Aprobado", { exact: true })).toBeVisible();
  await page.reload();
  await expect(delivery.getByText("Aprobado", { exact: true })).toBeVisible();

  await delivery.getByText("Versiones anteriores (1)", { exact: true }).click();
  await delivery.getByText("Versión 1 · Cambios solicitados", { exact: true }).click();
  await expect(delivery.getByText(reason)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("oficina.png") });

  await delivery.getByRole("button", { name: "Editar versión" }).click();
  await delivery.getByLabel("Texto del borrador").fill("Horario actualizado a las 18:30.");
  await delivery.getByRole("button", { name: "Guardar nueva versión" }).click();
  await expect(delivery.getByText("Borrador · Versión 3")).toBeVisible();
  await expect(delivery.getByText("Para revisar", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("los agentes corrigen, aprueban y simulan el envío sin intervención", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar con cuenta de prueba" }).click();
  const form = page.getByRole("region", { name: "Nuevo encargo" });
  await form.getByRole("button", { name: "Usar ejemplo" }).click();
  await form.getByRole("checkbox", { name: "Revisión y envío automáticos (simulados)" }).check();
  await form.getByRole("button", { name: "Crear encargo" }).click();

  const delivery = page.getByRole("region", { name: "Entrega", exact: true });
  await expect(delivery.getByText("Envío simulado a Guardados completado", { exact: true }))
    .toBeVisible({ timeout: 20_000 });
  await expect(delivery.getByText(/Aprobada por Revisor el/)).toBeVisible();
  await expect(delivery.getByText("Publicador · Versión 2", { exact: true })).toBeVisible();
  await expect(delivery.getByText("Fuente: calendario simulado de Oficina.", { exact: true })).toBeVisible();
  await expect(delivery.getByRole("button", { name: "Aprobar versión" })).toHaveCount(0);
  const receipt = await delivery.getByText(/Referencia de prueba/).textContent();
  await page.reload();
  await expect(delivery.getByText(receipt!, { exact: true })).toBeVisible();
  await delivery.getByText("Versiones anteriores (1)", { exact: true }).click();
  await delivery.getByText("Versión 1 · Cambios solicitados", { exact: true }).click();
  await expect(delivery.getByText(/Añade la fuente del calendario simulado/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test("una rutina conserva el flujo automático al ejecutarse", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "La rutina de prueba se configura una vez.");
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar con cuenta de prueba" }).click();
  const routine = page.getByRole("region", { name: "Rutina editorial" });
  await routine.getByLabel("Encargo habitual").fill("Prepara el resumen ficticio de la rutina de prueba.");
  await routine.getByRole("checkbox", { name: "Activar rutina" }).uncheck();
  await routine.getByRole("checkbox", { name: "Revisión y envío automáticos (simulados)" }).check();
  await routine.getByRole("button", { name: "Guardar rutina" }).click();
  await expect(routine.getByText("Rutina guardada.", { exact: true })).toBeVisible();
  await routine.getByRole("button", { name: "Ejecutar ahora" }).click();
  await expect(page).toHaveURL(/task=[0-9a-f-]{36}#plano$/);
  const taskId = new URL(page.url()).searchParams.get("task");
  await expect(routine.getByRole("link", { name: "Ver encargo de la fecha" })).toHaveAttribute("href", new RegExp(`task=${taskId}`));

  const delivery = page.getByRole("region", { name: "Entrega", exact: true });
  await expect(delivery.getByText("Envío simulado a Guardados completado", { exact: true }))
    .toBeVisible({ timeout: 20_000 });
  await expect(delivery.getByText(/Aprobada por Revisor el/)).toBeVisible();
  await expect(routine.getByRole("checkbox", { name: "Revisión y envío automáticos (simulados)" })).toBeChecked();
});

test("el panel separa la actividad y los encargos por fecha", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar con cuenta de prueba" }).click();
  await expect(page.getByRole("navigation", { name: "Fecha de la oficina" }).getByText("Hoy")).toBeVisible();

  await page.getByLabel("Elegir fecha").fill("2000-01-02");
  await page.getByRole("button", { name: "Ver", exact: true }).click();
  await expect(page).toHaveURL(/\?date=2000-01-02$/);
  await expect(page.getByRole("region", { name: "Actividad reciente" })).toContainText("Esta fecha todavía no tiene actividad.");
  await expect(page.getByRole("region", { name: "Encargos recientes" })).toContainText("Esta fecha todavía no tiene encargos.");
  await page.getByRole("link", { name: "Oficina, panel de hoy" }).click();
  await expect(page.getByRole("navigation", { name: "Fecha de la oficina" }).getByText("Hoy")).toHaveAttribute("aria-current", "date");
});

test("el acceso de lectura y el aislamiento se aplican también en la API", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Las reglas de la API son independientes del dispositivo.");

  await page.goto("/login");
  await page.getByLabel("Correo").fill("lector@oficina.test");
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("Tu cuenta tiene acceso de solo lectura.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear encargo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Aprobar versión" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Poner|Cambiar) mote$/ })).toHaveCount(0);
  await page.goto(`/agentes/${ownAgent}?vista=instrucciones`);
  await expect(page.getByRole("heading", { name: "Analista", exact: true })).toBeVisible();
  await expect(page.getByText("Vigente", { exact: true })).toBeVisible();
  await page.goto(`/agentes/${foreignAgent}?vista=instrucciones`);
  await expect(page.getByRole("heading", { name: "Ficha no disponible" })).toBeVisible();

  const reader = await authenticate(request, "lector@oficina.test");
  const readerWrite = await request.post(`${endpoint}/rest/v1/rpc/create_office_task`, {
    headers: reader,
    data: { p_request_id: randomUUID(), p_agent_id: ownAgent, p_brief: "Encargo bloqueado para un lector." },
  });
  expect(readerWrite.status()).toBe(403);
  const readerNickname = await request.patch(`${endpoint}/rest/v1/agents?id=eq.${ownAgent}&select=nickname`, {
    headers: { ...reader, Prefer: "return=representation" },
    data: { nickname: "Cambio no autorizado" },
  });
  expect(await readerNickname.json()).toEqual([]);

  const operator = await authenticate(request, "editor@oficina.test");
  const otherAgent = await request.get(`${endpoint}/rest/v1/agents?id=eq.${foreignAgent}&select=id`, { headers: operator });
  expect(await otherAgent.json()).toEqual([]);
  const foreignNickname = await request.patch(`${endpoint}/rest/v1/agents?id=eq.${foreignAgent}&select=nickname`, {
    headers: { ...operator, Prefer: "return=representation" },
    data: { nickname: "Fuera de la oficina" },
  });
  expect(await foreignNickname.json()).toEqual([]);
  const fixedRole = await request.patch(`${endpoint}/rest/v1/agents?id=eq.${ownAgent}`, {
    headers: operator, data: { name: "Cambio de puesto" },
  });
  expect(fixedRole.status()).toBe(403);
  const workerAccess = await request.post(`${endpoint}/rest/v1/rpc/claim_office_run`, { headers: operator, data: {} });
  expect(workerAccess.status()).toBe(403);

  const otherOffice = await authenticate(request, "editor@otra-oficina.test");
  const protectedTasks = await request.get(`${endpoint}/rest/v1/tasks?agent_id=eq.${ownAgent}&select=id`, { headers: otherOffice });
  expect(await protectedTasks.json()).toEqual([]);
});

test("el mote se conserva en el plano y puede quitarse desde la ficha", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "La segunda oficina sirve de entorno aislado para esta prueba.");

  const headers = await authenticate(request, "editor@otra-oficina.test");
  const agentURL = `${endpoint}/rest/v1/agents?id=eq.${foreignAgent}&select=nickname`;
  const original = await request.get(agentURL, { headers });
  expect(original.ok()).toBeTruthy();
  const [{ nickname: oldNickname }] = await original.json();

  await page.goto("/login");
  await page.getByLabel("Correo").fill("editor@otra-oficina.test");
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const agent = page.getByRole("region", { name: "Analista externo", exact: true });
  const nickname = `Lince ${randomUUID().slice(0, 5)}`;
  const mapMarker = page.getByRole("link", { name: `Abrir puesto de Analista externo (${nickname}), Disponible` });

  try {
    await agent.getByRole("button", { name: /^(Poner|Cambiar) mote$/ }).click();
    await expect(agent.getByLabel("Mote", { exact: true })).toBeFocused();
    await agent.getByLabel("Mote", { exact: true }).fill(nickname);
    await agent.getByRole("button", { name: "Guardar mote" }).click();
    await expect(mapMarker).toBeVisible();
    await page.reload();
    await expect(mapMarker).toBeVisible();
    await expect(agent.getByRole("heading", { name: "Analista externo", exact: true })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Flujo de trabajo" }).getByText(nickname, { exact: true })).toBeVisible();
    await agent.getByRole("link", { name: "Ver ficha" }).click();
    await expect(page.getByRole("navigation", { name: "Secciones de la ficha" })).toBeVisible();
    await expect(page.getByRole("main").getByText(nickname, { exact: true })).toBeVisible();
    await page.getByRole("link", { name: /Volver al plano/ }).click();

    await agent.getByRole("button", { name: "Cambiar mote" }).click();
    await agent.getByRole("button", { name: "Quitar mote" }).click();
    await expect(page.getByRole("link", { name: "Abrir puesto de Analista externo, Disponible" })).toBeVisible();
    await expect(agent.getByRole("button", { name: "Poner mote" })).toBeVisible();
  } finally {
    const restored = await request.patch(agentURL, { headers, data: { nickname: oldNickname } });
    expect(restored.ok()).toBeTruthy();
  }
});

test("repetir operaciones concurrentes no duplica el encargo ni sus revisiones", async ({ request }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "La idempotencia se verifica en PostgreSQL.");

  const headers = await authenticate(request, "editor@oficina.test");
  const taskId = randomUUID();
  const data = {
    p_request_id: taskId,
    p_agent_id: ownAgent,
    p_brief: "Informe de prueba sobre la idempotencia del encargo.",
  };
  const submit = () => request.post(`${endpoint}/rest/v1/rpc/create_office_task`, { headers, data });
  for (const result of await Promise.all([submit(), submit()])) {
    expect(result.ok()).toBeTruthy();
    expect(await result.json()).toBe(taskId);
  }
  await expect.poll(async () => {
    const response = await request.get(
      `${endpoint}/rest/v1/tasks?id=eq.${taskId}&select=status,artifacts(artifact_versions(version))`,
      { headers },
    );
    expect(response.ok()).toBeTruthy();
    return response.json();
  }, { timeout: 12_000 }).toEqual([
    { status: "review", artifacts: { artifact_versions: [{ version: 1 }] } },
  ]);

  const chain = await request.get(
    `${endpoint}/rest/v1/tasks?id=eq.${taskId}&select=runs(id,run_steps(position,workflow_role,status,result_body))`,
    { headers },
  );
  expect(chain.ok()).toBeTruthy();
  const [{ runs }] = await chain.json();
  const steps = runs.run_steps.sort((left: { position: number }, right: { position: number }) => left.position - right.position);
  expect(steps.map((step: { workflow_role: string }) => step.workflow_role)).toEqual(["analyst", "editor", "reviewer"]);
  expect(steps.every((step: { status: string }) => step.status === "completed")).toBe(true);
  expect(steps[1].result_body).toContain(steps[0].result_body);
  expect(steps[2].result_body).toContain(steps[1].result_body);

  const review = (
    actor: typeof headers, version: number, action: string, text?: string,
  ) => request.post(`${endpoint}/rest/v1/rpc/review_office_delivery`, {
    headers: actor,
    data: { p_task_id: taskId, p_version: version, p_status: "review", p_action: action, p_text: text },
  });
  const reader = await authenticate(request, "lector@oficina.test");
  expect((await review(reader, 1, "approve")).status()).toBe(403);
  const otherOffice = await authenticate(request, "editor@otra-oficina.test");
  expect((await review(otherOffice, 1, "approve")).status()).toBe(403);
  const hiddenSteps = await request.get(`${endpoint}/rest/v1/run_steps?run_id=eq.${runs.id}&select=position`, {
    headers: otherOffice,
  });
  expect(await hiddenSteps.json()).toEqual([]);

  const corrected = "Borrador revisado para probar solicitudes concurrentes.";
  const saves = await Promise.all([review(headers, 1, "save", corrected), review(headers, 1, "save", corrected)]);
  expect(saves.every((response) => response.ok())).toBe(true);
  expect((await review(headers, 1, "approve")).status()).toBe(409);

  const approvals = await Promise.all([review(headers, 2, "approve"), review(headers, 2, "approve")]);
  expect(approvals.every((response) => response.ok())).toBe(true);
  const response = await request.get(
    `${endpoint}/rest/v1/tasks?id=eq.${taskId}&select=status,artifacts(artifact_versions(version,artifact_reviews(decision)))`,
    { headers },
  );
  expect(response.ok()).toBeTruthy();
  const [delivery] = await response.json();
  expect(delivery.status).toBe("approved");
  expect(delivery.artifacts.artifact_versions).toEqual(expect.arrayContaining([
    { version: 1, artifact_reviews: null },
    { version: 2, artifact_reviews: { decision: "approved" } },
  ]));
  expect(delivery.artifacts.artifact_versions).toHaveLength(2);
});
