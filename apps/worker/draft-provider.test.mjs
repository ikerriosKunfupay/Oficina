import assert from "node:assert/strict";
import test from "node:test";
import { createDraftProvider } from "./draft-provider.mjs";

test("los proveedores reciben la aportación anterior y devuelven un texto limitado", async () => {
  const simulated = createDraftProvider({});
  const brief = "Prepara el informe de una jornada ficticia.";
  const analysis = await simulated.run({ role: "analyst", brief });
  const edit = await simulated.run({ role: "editor", brief, priorBody: analysis.body });
  assert.ok(edit.body.includes(analysis.body));

  const openai = createDraftProvider({
    OFICINA_AI_PROVIDER: "openai", OPENAI_API_KEY: "test", OPENAI_MODEL: "test-model",
  }, async (url, request) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const payload = JSON.parse(request.body);
    assert.deepEqual(JSON.parse(payload.input), { encargo: brief, aportacion_anterior: edit.body });
    assert.equal(payload.text.format.strict, true);
    assert.equal(payload.store, false);
    return Response.json({
      status: "completed", model: "test-model", usage: { input_tokens: 17, output_tokens: 12 },
      output: [{ type: "message", content: [{ type: "output_text", text: '{"body":"Borrador revisado"}' }] }],
    });
  });
  assert.deepEqual(await openai.run({ role: "reviewer", brief, priorBody: edit.body, instructions: "Revisa." }), {
    body: "Borrador revisado", provider: "openai", model: "test-model", inputTokens: 17, outputTokens: 12,
  });
});

test("el proveedor mantiene el encargo pendiente si la respuesta está incompleta", async () => {
  const provider = createDraftProvider({
    OFICINA_AI_PROVIDER: "openai", OPENAI_API_KEY: "test", OPENAI_MODEL: "test-model",
  }, async () => Response.json({
    status: "incomplete", output: [{ type: "message", content: [{ type: "output_text", text: '{"body":"Texto parcial"}' }] }],
  }));
  await assert.rejects(() => provider.run({ role: "editor", brief: "Entrega de prueba." }), /IncompleteDraft/);
});
