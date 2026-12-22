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
 *  - si no, un sustituto del mismo patrón + tipo (prefiriendo el mismo tren);
 *  - si no hay ninguno, null (se omite ese ejercicio).
 */
export function adaptarEjercicio(
  prescritoNombre: string,
  equipoCliente: string,
  libreria: EjLib[],
): EjLib | null {
  const permitidos = equipamientosPermitidos(equipoCliente);
  const disponible = (e: EjLib) => e.equipamiento != null && permitidos.includes(e.equipamiento);

  const prescrito = libreria.find((e) => e.nombre === prescritoNombre) ?? null;
  if (prescrito && disponible(prescrito)) return prescrito;
  if (!prescrito) return null;

  const candidatos = libreria.filter(
    (e) => disponible(e) && e.patron === prescrito.patron && e.tipo === prescrito.tipo,
  );
  if (candidatos.length === 0) return null;

  // Preferir el mismo tren (superior/inferior) que el prescrito.
  const mismoTren = candidatos.find((e) => e.tren === prescrito.tren);
  return mismoTren ?? candidatos[0]!;
}
