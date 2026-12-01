import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const check = process.argv[2] === "--check";
const start = "<!-- inventario:inicio -->";
const end = "<!-- inventario:fin -->";
const sourceExtension = /\.(?:[cm]?js|jsx|tsx?|css|json|sql|toml)$/;
const scopes = {
  "FRONTEND.md": ["apps/web/app", "apps/web/ui", "apps/web/lib", "apps/web/next.config.ts", "apps/web/package.json"],
  "BACKEND.md": ["apps/web/server", "apps/web/lib", "apps/web/proxy.ts", "apps/worker", "supabase/migrations",
    "supabase/config.toml", "supabase/supabase.lock", "supabase/seed.sql", "scripts/configure-local.mjs", "scripts/sql"],
};

function sourceFiles(relativePath) {
  const absolutePath = join(root, relativePath);
  if (statSync(absolutePath).isFile()) return [relativePath];

  return readdirSync(absolutePath, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith(".") && entry.name !== "node_modules")
    .flatMap((entry) => {
      const path = relativePath + "/" + entry.name;
      if (entry.isDirectory()) return sourceFiles(path);
      return entry.isFile() && sourceExtension.test(entry.name) ? [path] : [];
    });
}

for (const [name, sources] of Object.entries(scopes)) {
  const target = join(root, "docs", name);
  const existing = readFileSync(target, "utf8");
  const begin = existing.indexOf(start);
  const finish = existing.indexOf(end);
  if (begin < 0 || finish <= begin) throw new Error(`Revisa los marcadores de docs/${name}`);

  const files = sources.flatMap(sourceFiles).sort();
  const hash = createHash("sha256");
  for (const path of files) {
    const body = readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n");
    hash.update(JSON.stringify([path, body]));
  }
  const fingerprint = hash.digest("hex").slice(0, 12);
  const links = files.map((path) => "- [`" + path + "`](../" + encodeURI(path) + ")");
  const inventory = [
    start,
    "",
    "Este bloque se genera con `pnpm docs:sync`.",
    "",
    `Huella del código \`${fingerprint}\``,
    "",
    ...links,
    "",
    "",
  ].join("\n");
  const updated = existing.slice(0, begin) + inventory + existing.slice(finish);
  if (updated === existing) continue;

  if (check) {
    console.error(`docs/${name} necesita actualizarse. Ejecuta pnpm docs:sync.`);
    process.exitCode = 1;
  } else {
    writeFileSync(target, updated);
    console.log(`Actualizado docs/${name}`);
  }
}
