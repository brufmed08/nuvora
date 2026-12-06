// Signos vitales: lectura de registros y rangos de referencia por edad.
// Los rangos son una referencia para interpretar: la fiebre, el llanto o el sueño los mueven, y el criterio es del médico.

export const FUENTE_SIGNOS =
  "Frecuencia cardiaca en vigilia y frecuencia respiratoria normales por edad, de las tablas de referencia actuales del curso PALS (Pediatric Advanced Life Support) de la American Heart Association.";

// hastaDias: límite superior (exclusivo) de la edad en días.
const REFERENCIAS = [
  { hastaDias: 28, grupo: "Recién nacido (menos de 28 días)", fc: [100, 205], fr: [30, 53] },
  { hastaDias: 365, grupo: "Lactante (1 a 12 meses)", fc: [100, 180], fr: [30, 53] },
  { hastaDias: 1096, grupo: "1 a 2 años", fc: [98, 140], fr: [22, 37] },
  { hastaDias: 2192, grupo: "3 a 5 años", fc: [80, 120], fr: [20, 28] },
  { hastaDias: 4383, grupo: "6 a 11 años", fc: [75, 118], fr: [18, 25] },
  { hastaDias: 5844, grupo: "12 a 15 años", fc: [60, 100], fr: [12, 20] },
];

export function referenciaPorEdad(dias) {
  if (!Number.isFinite(dias) || dias < 0) return null;
  return REFERENCIAS.find((r) => dias < r.hastaDias) ?? null;
}

export function edadEnDias(nacimiento, cuando) {
  if (!nacimiento) return NaN;
  const [a, m, d] = String(nacimiento).split("-").map(Number);
  const f = new Date(cuando);
  return Math.floor((Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) - Date.UTC(a, m - 1, d)) / 86400000);
}

/** Compara contra el rango: "bajo", "alto" o null si está dentro o no hay referencia. */
export function fueraDeRango(valor, rango) {
  const n = parseFloat(valor);
  if (!rango || !Number.isFinite(n)) return null;
  if (n < rango[0]) return "bajo";
  if (n > rango[1]) return "alto";
  return null;
}

export function presionMedia(pas, pad) {
  const s = parseFloat(pas);
  const d = parseFloat(pad);
  if (!Number.isFinite(s) || !Number.isFinite(d) || s <= 0 || d <= 0) return null;
  return Math.round((s + 2 * d) / 3);
}

/**
 * Une en una sola lista los signos de las notas y los de los registros de signos y medidas.
 * Los registros de medidas que solo traen peso, talla o PC (los que crea cada nota) no se repiten aquí.
 */
export function filasSignos(notas, somatometrias) {
  const filas = [];
  for (const n of notas) {
    if (!n.datos || n.anulado_en) continue;
    const s = n.datos.signos ?? {};
    if (!CAMPOS_SIGNOS.some((c) => s[c] !== undefined && s[c] !== "" && s[c] !== null)) continue;
    filas.push({ origen: "nota", id: n.id, fecha: n.creado_en, ...s });
  }
  for (const r of somatometrias) {
    if (!r.datos || r.anulado_en) continue;
    if (!CAMPOS_SIGNOS.some((c) => r.datos[c] !== undefined && r.datos[c] !== "" && r.datos[c] !== null)) continue;
    filas.push({ origen: "registro", id: r.id, ...r.datos, fecha: r.datos.fecha || r.creado_en });
  }
  return filas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

const CAMPOS_SIGNOS = ["temperatura", "fc", "fr", "sat", "ta", "pas", "pad", "glucosa"];

export function textoTension(f) {
  if (f.pas && f.pad) {
    const pam = f.pam ?? presionMedia(f.pas, f.pad);
    return `${f.pas}/${f.pad}${pam ? ` (PAM ${pam})` : ""}`;
  }
  return f.ta ?? "";
}
