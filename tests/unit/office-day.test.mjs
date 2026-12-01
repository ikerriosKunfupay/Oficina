import assert from "node:assert/strict";
import test from "node:test";
import { dayInZone, officeDay, officeDayBounds } from "../../apps/web/lib/office-day.ts";

test("la oficina usa la fecha en Madrid aunque UTC siga en el día anterior", () => {
  assert.equal(dayInZone(new Date("2026-11-30T23:15:00Z"), "Europe/Madrid"), "2026-12-01");
  assert.equal(officeDay("2026-02-31", "2026-12-01"), "2026-12-01");
});

test("el día local conserva las transiciones de horario de Madrid", () => {
  for (const [day, duration] of [["2026-03-29", 23], ["2026-10-25", 25]]) {
    const { from, to } = officeDayBounds(day, "Europe/Madrid");
    assert.equal(dayInZone(new Date(from), "Europe/Madrid"), day);
    assert.equal((Date.parse(to) - Date.parse(from)) / 3_600_000, duration);
  }
});
