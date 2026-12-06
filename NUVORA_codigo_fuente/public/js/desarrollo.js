// Prueba de Evaluación del Desarrollo Infantil (EDI). NUVORA no reproduce los ítems del manual: el médico aplica
// la prueba con su formato oficial y aquí registra el color de cada eje. La calificación global sigue las reglas
// por bloques del manual (Secretaría de Salud, 2013, pp. 11 a 13), y el médico puede ajustarla.

export const FUENTE_EDI =
  "Manual para la aplicación de la prueba Evaluación del Desarrollo Infantil «EDI», Secretaría de Salud, 2013. Calificación global por bloques: pp. 11 a 13; corrección de edad: pp. 7 y 10.";

// Grupos de edad en días. El grupo 15 (60 a 71 meses) corresponde a la edición del manual que lo incluye.
export const GRUPOS = [
  { n: 1, desde: 30, hasta: 59, texto: "1 mes a 1 mes 29 días" },
  { n: 2, desde: 60, hasta: 89, texto: "2 meses a 2 meses 29 días" },
  { n: 3, desde: 90, hasta: 119, texto: "3 meses a 3 meses 29 días" },
  { n: 4, desde: 120, hasta: 149, texto: "4 meses a 4 meses 29 días" },
  { n: 5, desde: 150, hasta: 209, texto: "5 meses a 6 meses 29 días" },
  { n: 6, desde: 210, hasta: 299, texto: "7 meses a 9 meses 29 días" },
  { n: 7, desde: 300, hasta: 389, texto: "10 meses a 12 meses 29 días" },
  { n: 8, desde: 390, hasta: 479, texto: "13 meses a 15 meses 29 días" },
  { n: 9, desde: 480, hasta: 569, texto: "16 meses a 18 meses 29 días" },
  { n: 10, desde: 570, hasta: 749, texto: "19 meses a 24 meses 29 días" },
  { n: 11, desde: 750, hasta: 929, texto: "25 meses a 30 meses 29 días" },
  { n: 12, desde: 930, hasta: 1109, texto: "31 meses a 36 meses 29 días" },
  { n: 13, desde: 1110, hasta: 1469, texto: "37 meses a 48 meses 29 días" },
  { n: 14, desde: 1470, hasta: 1799, texto: "49 meses a 59 meses 29 días" },
  { n: 15, desde: 1800, hasta: 2159, texto: "60 meses a 71 meses 29 días" },
];

export const AREAS = [
  ["mg", "Motriz gruesa"],
  ["mf", "Motriz fina"],
  ["le", "Lenguaje"],
  ["so", "Social"],
  ["co", "Conocimiento"],
];

export const RESULTADOS = {
  verde: "Desarrollo normal",
  amarillo: "Rezago en el desarrollo",
  rojo: "Riesgo de retraso en el desarrollo",
};

const DIA = 86400000;
const fecha = (t) => {
  const [a, m, d] = String(t).slice(0, 10).split("-").map(Number);
  return Date.UTC(a, (m || 1) - 1, d || 1);
};

/** Edad cronológica y corregida en días. Se corrige si nació antes de las 37 semanas y tiene menos de 2 años. */
export function edadEdi(nacimiento, semanas, evaluacion) {
  const cronologica = Math.round((fecha(evaluacion) - fecha(nacimiento)) / DIA);
  const sdg = Number(semanas);
  const corrige = sdg > 0 && sdg < 37 && cronologica < 730;
  const resta = corrige ? Math.round((40 - sdg) * 7) : 0;
  return { cronologica, corregida: Math.max(0, cronologica - resta), resta, corrige };
}

export const grupoPorEdad = (dias) => GRUPOS.find((g) => dias >= g.desde && dias <= g.hasta) ?? null;

/** Bloque A: grupo 1. Bloque B: grupos 2 a 4. Bloque C: grupos 5 en adelante. */
export const bloque = (grupo) => (grupo <= 1 ? "A" : grupo <= 4 ? "B" : "C");

/** En el grupo 1 cada área solo puede quedar en verde o en rojo. */
export const coloresArea = (grupo) => (grupo <= 1 ? ["verde", "rojo"] : ["verde", "amarillo", "rojo"]);

export function textoEdad(dias) {
  if (!Number.isFinite(dias) || dias < 0) return "";
  const meses = Math.floor(dias / 30.4375);
  const resto = Math.round(dias - meses * 30.4375);
  if (meses < 1) return `${dias} días`;
  return `${meses} ${meses === 1 ? "mes" : "meses"}${resto > 0 ? ` ${resto} ${resto === 1 ? "día" : "días"}` : ""}`;
}

/**
 * Calificación global según el bloque. Devuelve el color y las razones, para que el médico vea por qué.
 * e = { grupo, areas: { mg: "verde" | "amarillo" | "rojo", ... }, neuro: "verde" | "rojo", alarma: "verde" | "rojo", alertas: n, frb: n }
 */
export function calificar(e) {
  const b = bloque(e.grupo);
  const areas = AREAS.map(([id, nombre]) => ({ nombre, color: e.areas?.[id] ?? "verde" }));
  const rojas = areas.filter((a) => a.color === "rojo").map((a) => a.nombre);
  const amarillas = areas.filter((a) => a.color === "amarillo").map((a) => a.nombre);
  const alertas = Math.max(0, Number(e.alertas) || 0);
  const frb = Math.max(0, Number(e.frb) || 0);
  const rojo = [];
  const amarillo = [];

  if (rojas.length) rojo.push(`${rojas.length === 1 ? "Área" : "Áreas"} en rojo: ${rojas.join(", ")}`);
  if (e.neuro === "rojo") rojo.push("Exploración neurológica en rojo");
  if (b !== "A" && e.alarma === "rojo") rojo.push("Señales de alarma en rojo");
  if (b === "B" && amarillas.length >= 2) rojo.push(`Dos o más áreas en amarillo: ${amarillas.join(", ")}`);

  if (b === "C" && amarillas.length) amarillo.push(`${amarillas.length === 1 ? "Área" : "Áreas"} en amarillo: ${amarillas.join(", ")}`);
  if (b === "B" && amarillas.length === 1) amarillo.push(`Área en amarillo: ${amarillas[0]}`);
  if (b !== "C") {
    if (alertas >= 2) amarillo.push(`${alertas} señales de alerta`);
    if (frb >= 2) amarillo.push(`${frb} factores de riesgo biológico`);
    if (alertas === 1 && frb === 1) amarillo.push("Una señal de alerta y un factor de riesgo biológico");
  }

  if (rojo.length) return { color: "rojo", texto: RESULTADOS.rojo, razones: rojo, bloque: b };
  if (amarillo.length) return { color: "amarillo", texto: RESULTADOS.amarillo, razones: amarillo, bloque: b };
  const nota =
    b === "C"
      ? "Todas las áreas, las señales de alarma y la exploración neurológica en verde. En este bloque los factores de riesgo y las señales de alerta no cambian la calificación."
      : "Todas las áreas y la exploración neurológica en verde, sin combinación de alertas o factores de riesgo que la cambie.";
  return { color: "verde", texto: RESULTADOS.verde, razones: [nota], bloque: b };
}
