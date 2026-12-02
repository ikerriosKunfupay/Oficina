import { setTimeout as sleep } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { createDraftProvider } from "./draft-provider.mjs";

const url = process.env.SUPABASE_URL;
const workerKey = process.env.SUPABASE_WORKER_KEY;
if (!url || !workerKey) {
  throw new Error("Falta la configuración de Supabase del worker.");
}
const db = createClient(url, workerKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const provider = createDraftProvider(process.env);
const simulation = provider.name === "simulated" ? provider : createDraftProvider({});

let stopping = false;
let nextRoutineCheck = 0;
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => { stopping = true; });
}

console.info(`Worker de Oficina listo (${provider.name}).`);
while (!stopping) {
  if (performance.now() >= nextRoutineCheck) {
    nextRoutineCheck = performance.now() + 5000;
    try {
      const { data: enqueued, error } = await db.rpc("enqueue_due_office_routines");
      if (error) throw error;
      if (enqueued) console.info("Encargos programados en cola:", enqueued);
    } catch (error) {
      console.error("Las rutinas se volverán a consultar.", error.code ?? error.name);
    }
    try {
      const { data: receipt, error } = await db.rpc("simulate_office_saved_message");
      if (error) throw error;
      if (receipt) console.info("Publicador confirmó un envío simulado a Guardados:", receipt);
    } catch (error) {
      console.error("Los envíos simulados se volverán a consultar.", error.code ?? error.name);
    }
  }

  try {
    const { data: job, error } = await db.rpc("claim_office_run");
    if (error) throw error;
    if (!job) {
      await sleep(600);
      continue;
    }

    const jobProvider = job.automaticReview ? simulation : provider;
    if (jobProvider.name === "simulated") await sleep(1400);
    const draft = await jobProvider.run(job);
    if (job.automaticReview && job.role === "reviewer") {
      const { data: completed, error: reviewError } = await db.rpc("finish_office_automatic_review", {
        p_run_id: job.runId,
        p_lease: job.lease,
        p_decision: draft.decision,
        p_note: draft.body,
      });
      if (reviewError) throw reviewError;
      if (completed) console.info(`${job.agentName} registró su decisión en ${job.runId}`);
      continue;
    }
    const { data: completed, error: finishError } = await db.rpc("finish_office_step", {
      p_run_id: job.runId,
      p_lease: job.lease,
      p_body: draft.body,
      p_provider: draft.provider,
      p_model: draft.model ?? null,
      p_input_tokens: draft.inputTokens ?? null,
      p_output_tokens: draft.outputTokens ?? null,
    });
    if (finishError) throw finishError;
    if (completed) console.info(`${job.agentName} completó su paso en ${job.runId}`);
  } catch (error) {
    console.error("La ejecución se volverá a consultar.", error.code ?? error.name);
    await sleep(1400);
  }
}
