"use client";

import { useActionState } from "react";
import { signIn } from "@/server/actions";

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, submit, pending] = useActionState(signIn, {});

  return (
    <form className="login-form" action={submit}>
      <label htmlFor="email">Correo</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Contraseña</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="primary" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      {demo && <button className="secondary" name="access" value="demo" formNoValidate disabled={pending}>
        Entrar con cuenta de prueba
      </button>}
    </form>
  );
}
