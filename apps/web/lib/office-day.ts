export function dayInZone(date: Date, timeZone: string) {
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return `${values.year.padStart(4, "0")}-${values.month}-${values.day}`;
}

export function officeDay(value: unknown, fallback: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return fallback;
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return fallback;
  return value;
}

export function shiftOfficeDay(day: string, offset: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().split("T")[0];
}

function localMidnight(day: string, timeZone: string) {
  const wallTime = Date.parse(`${day}T00:00:00Z`);
  const offsets = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" });
  let instant = wallTime;
  for (let attempt = 0; attempt < 3; attempt++) {
    const zone = offsets.formatToParts(instant).find(({ type }) => type === "timeZoneName")?.value;
    const match = zone?.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
    const offsetSeconds = match
      ? (Number(match[2]) * 3600 + Number(match[3]) * 60 + Number(match[4] ?? 0)) * (match[1] === "+" ? 1 : -1)
      : 0;
    const adjusted = wallTime - offsetSeconds * 1000;
    if (adjusted === instant) break;
    instant = adjusted;
  }
  return new Date(instant).toISOString();
}

export function officeDayBounds(day: string, timeZone: string) {
  return {
    from: localMidnight(day, timeZone),
    to: localMidnight(shiftOfficeDay(day, 1), timeZone),
  };
}

export function officeHref({ day, agentId, taskId, anchor }: {
  day?: string;
  agentId?: string;
  taskId?: string;
  anchor?: string;
} = {}) {
  const values = new URLSearchParams();
  if (day) values.set("date", day);
  if (agentId) values.set("agent", agentId);
  if (taskId) values.set("task", taskId);
  return `/${values.size ? `?${values}` : ""}${anchor ? `#${anchor}` : ""}`;
}
