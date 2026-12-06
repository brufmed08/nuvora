// Cartilla de vacunación. Esquema básico para niñas y niños según el PRONAM de Vacunación a lo largo de la vida
// (Consejo de Salubridad General). Cada dosis aplicada se guarda cifrada como registro "vacuna".

export const FUENTE_ESQUEMA =
  "Protocolo Nacional de Atención Médica (PRONAM) de Vacunación a lo largo de la vida. Consejo de Salubridad General, 1.ª edición aprobada el 19 de marzo de 2025; actualización del 30 de julio de 2026.";
export const URL_ESQUEMA = "https://dof.gob.mx/2026/CSG/PRONAM_Vacunacion_a_lo_largo_de_la_vida.pdf";

/**
 * meses: edad recomendada. edadMaximaDias: después ya no se aplica (rotavirus: 7 meses 29 días).
 * complementaria: no forma parte del esquema básico; no se marca como atrasada.
 */
export const ESQUEMA = [
  { id: "bcg", nombre: "BCG", dosis: [{ n: 1, meses: 0, edad: "Al nacer" }] },
  { id: "hepatitis_b", nombre: "Hepatitis B", dosis: [{ n: 1, meses: 0, edad: "Al nacer, primeras 24 horas" }] },
  {
    id: "hexavalente",
    nombre: "Hexavalente acelular (DPaT, VIP, Hib, HB)",
    dosis: [
      { n: 1, meses: 2, edad: "2 meses" },
      { n: 2, meses: 4, edad: "4 meses" },
      { n: 3, meses: 6, edad: "6 meses" },
      { n: 4, meses: 18, edad: "18 meses (refuerzo)" },
    ],
  },
  {
    id: "rotavirus",
    nombre: "Rotavirus",
    edadMaximaDias: 242,
    dosis: [
      { n: 1, meses: 2, edad: "2 meses" },
      { n: 2, meses: 4, edad: "4 meses" },
    ],
  },
  {
    id: "neumococo",
    nombre: "Neumocócica conjugada",
    dosis: [
      { n: 1, meses: 2, edad: "2 meses" },
      { n: 2, meses: 4, edad: "4 meses" },
      { n: 3, meses: 12, edad: "12 meses" },
    ],
  },
  {
    id: "influenza",
    nombre: "Influenza",
    nota: "Primera temporada: 2 dosis con 4 semanas de intervalo. Después, una dosis cada año.",
    dosis: [
      { n: 1, meses: 6, edad: "6 meses" },
      { n: 2, meses: 7, edad: "7 meses" },
    ],
  },
  {
    id: "covid19",
    nombre: "COVID-19",
    nota: "De 6 a 59 meses: 2 dosis con 4 semanas de intervalo y después una dosis anual.",
    dosis: [
      { n: 1, meses: 6, edad: "6 meses" },
      { n: 2, meses: 7, edad: "7 meses" },
    ],
  },
  {
    id: "srp",
    nombre: "SRP (sarampión, rubéola y parotiditis)",
    dosis: [
      { n: 1, meses: 12, edad: "12 meses" },
      { n: 2, meses: 18, edad: "18 meses" },
    ],
  },
  { id: "hepatitis_a", nombre: "Hepatitis A", dosis: [{ n: 1, meses: 18, edad: "18 meses" }] },
  { id: "dpt", nombre: "DPT", dosis: [{ n: 1, meses: 48, edad: "4 años" }] },
  { id: "vph", nombre: "VPH", dosis: [{ n: 1, meses: 132, edad: "5.º de primaria u 11 años" }] },
  {
    id: "varicela",
    nombre: "Varicela",
    complementaria: true,
    nota: "Una dosis al año de edad en guarderías y estancias infantiles, según disponibilidad estatal.",
    dosis: [{ n: 1, meses: 12, edad: "12 meses" }],
  },
];

const DIA = 86400000;

function fechaDe(texto) {
  const [a, m, d] = String(texto).slice(0, 10).split("-").map(Number);
  return new Date(a, (m || 1) - 1, d || 1, 12);
}

export function sumarMeses(nacimiento, meses) {
  const f = fechaDe(nacimiento);
  const dia = f.getDate();
  f.setMonth(f.getMonth() + meses);
  if (f.getDate() !== dia) f.setDate(0);
  return f;
}

export const textoIso = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;

/**
 * Arma la cartilla: una fila por dosis del esquema, con su estado, y aparte las vacunas registradas fuera del esquema.
 * registros: [{ id, datos: { vacuna, dosis, fecha, lote, ... }, anulado_en }]
 */
export function cartilla(nacimiento, registros, hoy = new Date()) {
  const vigentes = registros.filter((r) => r.datos && !r.anulado_en);
  const nac = fechaDe(nacimiento);
  const edadDias = Math.floor((hoy - nac) / DIA);
  const filas = [];
  for (const vacuna of ESQUEMA) {
    for (const dosis of vacuna.dosis) {
      const programada = sumarMeses(nacimiento, dosis.meses);
      const aplicada = vigentes.find((r) => r.datos.vacuna === vacuna.id && Number(r.datos.dosis) === dosis.n);
      let estado;
      if (aplicada) estado = { clave: "aplicada", texto: "Aplicada" };
      else if (vacuna.edadMaximaDias && edadDias > vacuna.edadMaximaDias) estado = { clave: "fuera", texto: "Fuera de edad" };
      else if (hoy < programada) estado = { clave: "programada", texto: "Programada" };
      else if (vacuna.complementaria) estado = { clave: "complementaria", texto: "Complementaria" };
      else if ((hoy - programada) / DIA > 30) estado = { clave: "atrasada", texto: "Atrasada" };
      else estado = { clave: "toca", texto: "Le toca" };
      filas.push({ vacuna, dosis, programada: textoIso(programada), estado, aplicada });
    }
  }
  const conocidas = new Set(filas.filter((f) => f.aplicada).map((f) => f.aplicada.id));
  const otras = vigentes.filter((r) => !conocidas.has(r.id));
  const pendientes = filas.filter((f) => ["atrasada", "toca"].includes(f.estado.clave));
  return { filas, otras, pendientes };
}

export const nombreDosis = (fila) => `${fila.vacuna.nombre}${fila.vacuna.dosis.length > 1 ? `, dosis ${fila.dosis.n}` : ""}`;
