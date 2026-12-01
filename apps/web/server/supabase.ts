import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

export function supabaseSettings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previewKey = process.env.VERCEL_ENV === "preview"
    ? process.env.SUPABASE_PREVIEW_GATEWAY_KEY
    : undefined;
  const key = previewKey || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Falta la configuración pública de Supabase.");
  return { url, key };
}

export async function serverClient() {
  const { url, key } = supabaseSettings();
  const jar = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (updates) => {
        try {
          updates.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Proxy ofrece el contexto de escritura durante un render de servidor.
        }
      },
    },
  });
}

export function demoEnabled() {
  return process.env.OFICINA_LOCAL_DEMO === "true"
    && /^http:\/\/(?:127\.0\.0\.1|localhost):[1-9]\d{0,4}$/.test(supabaseSettings().url);
}
