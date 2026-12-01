import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const status = execFileSync("supabase", ["status", "-o", "env"], {
  encoding: "utf8",
  env: { ...process.env, CI: "true", SUPABASE_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "pipe", "ignore"],
});
const configuration = Object.fromEntries(
  [...status.matchAll(/^([A-Z_]+)="([^"]*)"\r?$/gm)].map(([, key, value]) => [key, value]),
);
const endpoint = configuration.API_URL;
const publishable = configuration.PUBLISHABLE_KEY || configuration.ANON_KEY;
const service = configuration.SECRET_KEY || configuration.SERVICE_ROLE_KEY;

if (!["http://127.0.0.1:55421", "http://localhost:55421"].includes(endpoint) || !publishable || !service) {
  throw new Error("Arranca primero el proyecto local Oficina con supabase start.");
}

writeFileSync(new URL("../apps/web/.env.local", import.meta.url),
  `NEXT_PUBLIC_SUPABASE_URL=${endpoint}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${publishable}\nOFICINA_LOCAL_DEMO=true\n`,
  { mode: 0o600 });
writeFileSync(new URL("../apps/worker/.env.local", import.meta.url),
  `SUPABASE_URL=${endpoint}\nSUPABASE_WORKER_KEY=${service}\n`, { mode: 0o600 });
console.info("Configuración local creada para web y worker.");
