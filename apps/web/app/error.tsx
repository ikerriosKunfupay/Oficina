"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="login">
      <div className="login-panel">
        <h1>No se pudo abrir Oficina</h1>
        <p>Comprueba que Supabase local esté disponible y vuelve a intentarlo.</p>
        <button className="primary" onClick={reset}>Volver a intentar</button>
      </div>
    </main>
  );
}
