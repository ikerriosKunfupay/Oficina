import Link from "next/link";
import { officeHref, shiftOfficeDay } from "@/lib/office-day";
import { signOut } from "@/server/actions";

const shortDate = new Intl.DateTimeFormat("es-ES", {
  weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
});

export function OfficeTopbar({
  day, today, name, agentCount, taskCount, deliveryCount, canCreate,
}: {
  day: string;
  today: string;
  name: string;
  agentCount: number;
  taskCount: number;
  deliveryCount: number;
  canCreate: boolean;
}) {
  const days = [-2, -1, 0, 1, 2].map((offset) => shiftOfficeDay(day, offset));

  return (
    <header className="office-topbar" id="panel">
      <Link className="wordmark" href="/" aria-label="Oficina, panel de hoy">
        <span className="brand-mark" aria-hidden="true" />
        <span>Oficina<small>{name}</small></span>
      </Link>
      <div className="office-toolbar">
        <nav className="office-days" aria-label="Fecha de la oficina">
          {days.map((date) => (
            <Link key={date} href={officeHref({ day: date })}
              aria-current={date === day ? "date" : undefined} title={date}>
              {date === today ? "Hoy" : shortDate.format(new Date(`${date}T00:00:00Z`)).replace(/\./g, "")}
            </Link>
          ))}
        </nav>
        <form className="date-jump" action="/">
          <label className="sr-only" htmlFor="office-date">Elegir fecha</label>
          <input key={day} type="date" id="office-date" name="date" defaultValue={day} required />
          <button type="submit" className="secondary">Ver</button>
        </form>
        <dl className="office-metrics">
          <div><dt>Agentes</dt><dd>{agentCount}</dd></div>
          <div><dt>Encargos</dt><dd>{taskCount}</dd></div>
          <div><dt>Aportaciones</dt><dd>{deliveryCount}</dd></div>
        </dl>
      </div>
      <div className="office-header-actions">
        {canCreate && <a className="primary" href="#nuevo-encargo">Nuevo encargo</a>}
        <form action={signOut} className="mobile-session">
          <button type="submit" className="example">Cerrar sesión</button>
        </form>
      </div>
    </header>
  );
}
