import { redirect } from "next/navigation";
import { demoEnabled, serverClient } from "@/server/supabase";
import { LoginForm } from "@/ui/login-form";

export default async function Login() {
  const client = await serverClient();
  const { data } = await client.auth.getClaims();
  if (data?.claims?.sub) redirect("/");

  return (
    <main className="login">
      <div className="login-identity">
        <span className="brand-mark" aria-hidden="true" />
        <span>Oficina</span>
      </div>
      <div className="login-panel">
        <h1>Entra en tu oficina</h1>
        <p>Gestiona los encargos y las entregas de tus agentes.</p>
        <LoginForm demo={demoEnabled()} />
      </div>
    </main>
  );
}
