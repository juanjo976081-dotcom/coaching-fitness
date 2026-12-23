// Racha de entrenamiento (estilo Duolingo). Cuenta días ENTRENADOS seguidos.
// - Un día marcado como descanso ("hoy no") NO corta la racha (no suma, no resta).
// - Un día SIN registro (dejó de marcar) sí corta la racha.
// - El día de hoy tiene gracia: si todavía no lo marcó, la racha se calcula desde ayer.

export interface RegistroAsistencia {
  fecha: string; // 'YYYY-MM-DD'
  asistio: boolean;
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function calcularRacha(registros: RegistroAsistencia[], hoy: Date = new Date()): number {
  const map = new Map(registros.map((r) => [r.fecha, r.asistio]));
  const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()));

  let streak = 0;
  let esHoy = true;
  for (let i = 0; i < 400; i++) {
    const rec = map.get(iso(d));
    if (rec === undefined) {
      if (esHoy) {
        // Hoy aún sin marcar: gracia, seguimos desde ayer.
        esHoy = false;
        d.setUTCDate(d.getUTCDate() - 1);
        continue;
      }
      break; // hueco: se corta la racha
    }
    esHoy = false;
    if (rec === true) streak++;
    // si fue descanso (false), no suma pero no corta
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return streak;
}
