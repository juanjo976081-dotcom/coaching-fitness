// Adapta el plan al equipo disponible del cliente. Si el ejercicio prescrito
// (normalmente de gimnasio) no se puede hacer con su equipo, lo sustituye por
// otro del MISMO patrón y tipo que sí pueda hacer. Si no hay, se omite.

export interface EjLib {
  id: string;
  nombre: string;
  patron: string | null;
  tipo: 'compuesto' | 'accesorio';
  tren: string | null;
  equipamiento: string | null;
}

// Qué equipamientos de ejercicio puede usar cada opción de equipo del cliente.
export function equipamientosPermitidos(equipoCliente: string): string[] {
  switch (equipoCliente) {
    case 'Peso corporal':
      return ['Peso corporal'];
    case 'Casa con mancuernas':
      return ['Mancuerna', 'Peso corporal'];
    // 'Gimnasio completo' y 'Gimnasio básico'
    default:
      return ['Barra', 'Máquina', 'Mancuerna', 'Polea', 'Peso corporal'];
  }
}

/**
 * Devuelve el ejercicio a usar para un slot, dado el equipo del cliente:
 *  - si el prescrito está disponible, lo usa;
 *  - si no, un sustituto del mismo patrón (prefiriendo mismo tipo, mismo tren,
 *    y uno que NO se haya usado ya ese día, para no repetir);
 *  - si no hay ninguno del patrón, null (se omite ese ejercicio).
 *
 * @param usados nombres de ejercicios ya elegidos ese día (para evitar repetir).
 */
export function adaptarEjercicio(
  prescritoNombre: string,
  equipoCliente: string,
  libreria: EjLib[],
  usados: string[] = [],
): EjLib | null {
  const permitidos = equipamientosPermitidos(equipoCliente);
  const disponible = (e: EjLib) => e.equipamiento != null && permitidos.includes(e.equipamiento);

  const prescrito = libreria.find((e) => e.nombre === prescritoNombre) ?? null;
  if (prescrito && disponible(prescrito) && !usados.includes(prescrito.nombre)) return prescrito;
  if (!prescrito) return null;

  const mismoPatron = libreria.filter((e) => disponible(e) && e.patron === prescrito.patron);
  if (mismoPatron.length === 0) return null;

  // Evitar repetir lo ya usado ese día (si se puede).
  const noUsados = mismoPatron.filter((e) => !usados.includes(e.nombre));
  const pool = noUsados.length > 0 ? noUsados : mismoPatron;

  // Preferir mismo tipo (compuesto/accesorio); dentro de eso, mismo tren.
  const mismoTipo = pool.filter((e) => e.tipo === prescrito.tipo);
  const pref = mismoTipo.length > 0 ? mismoTipo : pool;
  const mismoTren = pref.find((e) => e.tren === prescrito.tren);
  return mismoTren ?? pref[0]!;
}
