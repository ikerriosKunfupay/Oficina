import Link from "next/link";
import styles from "@/ui/agent-profile.module.css";

export default function AgentNotFound() {
  return (
    <main className={styles.profile}>
      <div className={styles.header}>
        <h1>Ficha no disponible</h1>
        <Link href="/" className={styles.back}>Volver al plano</Link>
      </div>
    </main>
  );
}
