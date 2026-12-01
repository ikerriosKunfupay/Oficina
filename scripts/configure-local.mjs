import { spawnSync } from "node:child_process";
import { chmodSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const start = process.argv.includes("--start");
const args = start ? ["start", "--runtime", "native", "--preparation", "on-demand"] : ["status"];
const result = spawnSync("supabase", ["stack", ...args, "--output-format", "json"], {
  cwd: fileURLToPath(new URL("../", import.meta.url)),
  encoding: "utf8",
  env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "pipe", "inherit"],
});
if (result.status !== 0) {
  console.error(start
    ? "Falló el arranque de Supabase local. Revisa el mensaje anterior."
    : "Arranca primero Supabase local con pnpm local:start.");
  process.exit(result.status || 1);
}

let configuration;
try {
  configuration = JSON.parse(result.stdout);
} catch {
  throw new Error("No se pudo leer el estado de Supabase local.");
}
const { runtime, lifecycle, env } = configuration;
if (!start && lifecycle !== "running") {
  throw new Error("Arranca primero Supabase local con pnpm local:start.");
}
const endpoint = env?.API_URL;
const publishable = env?.PUBLISHABLE_KEY || env?.ANON_KEY;
const service = env?.SECRET_KEY || env?.SERVICE_ROLE_KEY;
if (runtime !== "native" || !/^http:\/\/(?:127\.0\.0\.1|localhost):[1-9]\d{0,4}$/.test(endpoint)
  || !publishable || !service) {
  throw new Error("La CLI debe devolver una instancia nativa de Supabase en localhost con sus claves.");
}

const files = [
  ["../apps/web/.env.local",
    `NEXT_PUBLIC_SUPABASE_URL=${endpoint}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${publishable}\nOFICINA_LOCAL_DEMO=true\n`],
  ["../apps/worker/.env.local", `SUPABASE_URL=${endpoint}\nSUPABASE_WORKER_KEY=${service}\n`],
];
for (const [path, content] of files) {
  const file = new URL(path, import.meta.url);
  writeFileSync(file, content, { mode: 0o600 });
  chmodSync(file, 0o600);
}
console.info(`Web y worker configurados para Supabase nativo en ${endpoint}.`);
