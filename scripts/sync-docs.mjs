import { isUtf8 } from "node:buffer";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, readlinkSync, statSync, writeFileSync } from "node:fs";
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

function fingerprint(files) {
  const hash = createHash("sha256");
  for (const path of files) {
    const absolutePath = join(root, path);
    if (lstatSync(absolutePath).isSymbolicLink()) {
      hash.update(JSON.stringify([path, { link: readlinkSync(absolutePath) }]));
      continue;
    }
    const bytes = readFileSync(absolutePath);
    const body = isUtf8(bytes) ? bytes.toString("utf8").replace(/\r\n/g, "\n") : { base64: bytes.toString("base64") };
    hash.update(JSON.stringify([path, body]));
  }
  return hash.digest("hex").slice(0, 12);
}

function updateInventory(path, lines) {
  const target = join(root, path);
  const existing = readFileSync(target, "utf8");
  const begin = existing.indexOf(start);
  const finish = existing.indexOf(end);
  if (begin < 0 || finish <= begin) throw new Error(`Revisa los marcadores de ${path}`);

  const inventory = [start, "", "Este bloque se genera con `pnpm docs:sync`.", "", ...lines, "", ""].join("\n");
  const updated = existing.slice(0, begin) + inventory + existing.slice(finish);
  if (updated === existing) return;

  if (check) {
    console.error(`${path} necesita actualizarse. Ejecuta pnpm docs:sync.`);
    process.exitCode = 1;
  } else {
    writeFileSync(target, updated);
    console.log(`Actualizado ${path}`);
  }
}

for (const [name, sources] of Object.entries(scopes)) {
  const files = sources.flatMap(sourceFiles).sort();
  const links = files.map((path) => "- [`" + path + "`](../" + encodeURI(path) + ")");
  updateInventory("docs/" + name, [`Huella del código \`${fingerprint(files)}\``, "", ...links]);
}

const versionable = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
  cwd: root,
  encoding: "utf8",
}).split("\0");
const repositoryFiles = [...new Set(versionable)].filter((path) => {
  if (!path || path === "todo.md") return false;
  const entry = lstatSync(join(root, path), { throwIfNoEntry: false });
  return entry?.isFile() || entry?.isSymbolicLink();
}).sort();
const migrations = repositoryFiles.filter((path) => /^supabase\/migrations\/[^/]+\.sql$/.test(path));
const latestMigration = migrations.at(-1);
updateInventory("todo.md", [
  `- Huella del repositorio \`${fingerprint(repositoryFiles)}\`.`,
  `- Migraciones de Supabase versionadas **${migrations.length}**.`,
  ...(latestMigration ? [`- Última migración [${latestMigration.split("/").at(-1)}](${encodeURI(latestMigration)}).`] : []),
]);
