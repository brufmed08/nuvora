// Plantillas de documentos médicos. Cada documento se guarda cifrado como registro "documento" con sus campos;
// el texto se arma al mostrarlo, con la marca del consultorio. Los campos libres siempre los escribe el médico.
import { crudo, fecha, h } from "./util.js";

const codigoCie = (c) => (c && c.length > 3 ? `${c.slice(0, 3)}.${c.slice(3)}` : c ?? "");
const textoCie = (lista = []) => lista.map((x) => `${codigoCie(x.c)} ${x.d}`).join("; ");
const dia = (v) => (v ? fecha(`${v}T12:00:00`) : "");
const parrafos = (texto) => String(texto ?? "").split(/\n{2,}|\n/).filter((t) => t.trim()).map((t) => h`<p>${t}</p>`);
const par = (etiqueta, valor) => (valor ? h`<p><strong>${etiqueta}:</strong> ${valor}</p>` : "");
const bloque = (etiqueta, valor) => (valor ? h`<div class="hoja-bloque"><strong>${etiqueta}</strong>${parrafos(valor)}</div>` : "");
const lista = (etiqueta, elementos) => (elementos?.length ? h`<div class="hoja-bloque"><strong>${etiqueta}</strong><ul>${elementos.map((x) => h`<li>${x}</li>`)}</ul></div>` : "");

const LABORATORIO = [
  "Biometría hemática completa", "Química sanguínea (glucosa, urea, creatinina, ácido úrico)", "Química sanguínea de 24 elementos", "Electrolitos séricos",
  "Perfil de lípidos", "Pruebas de función hepática", "Hemoglobina glucosilada (HbA1c)", "Glucosa en ayuno", "Curva de tolerancia a la glucosa",
  "Perfil tiroideo (TSH, T4 libre)", "Examen general de orina", "Urocultivo con antibiograma", "Coproparasitoscópico seriado (3)", "Coprológico",
  "Tiempos de coagulación (TP, TTPa, INR)", "Grupo sanguíneo y factor Rh", "Proteína C reactiva", "Velocidad de sedimentación globular",
  "Prueba inmunológica de embarazo (fracción beta hCG)", "VIH (prueba de 4.ª generación)", "VDRL / prueba treponémica", "Hepatitis B (HBsAg) y C (anti-VHC)",
  "Ferritina y perfil de hierro", "Vitamina B12 y ácido fólico", "Vitamina D (25-OH)", "Antígeno prostático específico", "Microalbuminuria / relación albúmina-creatinina",
  "Exudado faríngeo con cultivo", "Antígeno rápido para estreptococo", "Prueba rápida de influenza / COVID-19", "Dengue NS1 e IgM",
];
const GABINETE = [
  "Radiografía de tórax PA", "Radiografía de tórax PA y lateral", "Radiografía de senos paranasales", "Radiografía de columna lumbar AP y lateral",
  "Radiografía de rodilla AP y lateral", "Radiografía de mano o pie", "Radiografía de abdomen simple", "Ultrasonido abdominal superior", "Ultrasonido pélvico",
  "Ultrasonido obstétrico", "Ultrasonido renal y de vías urinarias", "Ultrasonido de tiroides", "Ultrasonido de mama", "Ultrasonido Doppler venoso o arterial",
  "Mastografía de tamizaje", "Densitometría ósea", "Electrocardiograma de 12 derivaciones", "Ecocardiograma transtorácico", "Prueba de esfuerzo",
  "Holter de 24 horas", "Monitoreo ambulatorio de presión arterial (MAPA)", "Espirometría con broncodilatador", "Tomografía computada", "Resonancia magnética",
  "Electroencefalograma", "Audiometría y timpanometría", "Endoscopia digestiva alta", "Colonoscopia",
];

export const PLANTILLAS = {
  certificado: {
    nombre: "Certificado médico",
    descripcion: "Estado de salud para escuela, trabajo, deporte o trámites.",
    titulo: "Certificado médico",
    campos: [
      { id: "resultado", etiqueta: "Resultado de la valoración", tipo: "select", opciones: ["clínicamente sano(a)", "apto(a), con las observaciones que se indican", "no apto(a) por el momento"] },
      { id: "finalidad", etiqueta: "Se expide para", tipo: "text", ejemplo: "inscripción escolar, actividad deportiva, trámite laboral…", requerido: true },
      { id: "grupo_sanguineo", etiqueta: "Grupo sanguíneo y Rh (si se conoce)", tipo: "text" },
      { id: "signos", etiqueta: "Signos y medidas", tipo: "text", ejemplo: "Peso 20 kg, talla 115 cm, TA 100/60 mmHg" },
      { id: "observaciones", etiqueta: "Observaciones", tipo: "textarea", ancho: true },
    ],
    contenido: (c, x) => h`
      <p>Quien suscribe, médico legalmente autorizado para ejercer la profesión, <strong>CERTIFICA</strong> que en esta fecha practicó examen médico a <strong>${x.paciente.nombre}</strong>${x.paciente.edad ? `, de ${x.paciente.edad} de edad` : ""}, y lo encontró <strong>${c.resultado}</strong>.</p>
      ${par("Grupo sanguíneo y Rh", c.grupo_sanguineo)}${par("Signos y medidas", c.signos)}${bloque("Observaciones", c.observaciones)}
      <p>Se extiende el presente a solicitud del interesado para ${c.finalidad}, el ${fecha(x.creado)}.</p>`,
  },
  constancia: {
    nombre: "Constancia de asistencia",
    descripcion: "Justificante de que el paciente o su acompañante acudió a consulta.",
    titulo: "Constancia de asistencia a consulta",
    campos: [
      { id: "fecha_consulta", etiqueta: "Fecha de la consulta", tipo: "date", requerido: true, hoy: true },
      { id: "hora_llegada", etiqueta: "Hora de llegada", tipo: "time" },
      { id: "hora_salida", etiqueta: "Hora de salida", tipo: "time" },
      { id: "acompanante", etiqueta: "Acompañante que también se justifica (opcional)", tipo: "text" },
      { id: "mostrar_dx", etiqueta: "Mencionar el diagnóstico", tipo: "select", opciones: ["No", "Sí"] },
      { id: "dirigido", etiqueta: "Dirigido a", tipo: "text", ejemplo: "A quien corresponda" },
    ],
    cie: true,
    contenido: (c, x) => h`
      <p><strong>${c.dirigido || "A quien corresponda"}:</strong></p>
      <p>Hago constar que <strong>${x.paciente.nombre}</strong> acudió a consulta médica en este consultorio el ${dia(c.fecha_consulta)}${c.hora_llegada ? `, de las ${c.hora_llegada}` : ""}${c.hora_salida ? ` a las ${c.hora_salida} horas` : ""}${c.acompanante ? `, acompañado(a) por ${c.acompanante}` : ""}.</p>
      ${c.mostrar_dx === "Sí" && x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}
      <p>Se extiende la presente para los fines que al interesado convengan.</p>`,
  },
  incapacidad: {
    nombre: "Incapacidad o reposo médico",
    descripcion: "Días de reposo con fechas y diagnóstico.",
    titulo: "Constancia de incapacidad médica",
    campos: [
      { id: "dias", etiqueta: "Días de reposo", tipo: "number", requerido: true, min: 1, max: 365 },
      { id: "desde", etiqueta: "A partir del", tipo: "date", requerido: true, hoy: true },
      { id: "tipo", etiqueta: "Tipo", tipo: "select", opciones: ["Enfermedad general", "Riesgo de trabajo", "Maternidad", "Postoperatorio"] },
      { id: "caracter", etiqueta: "Carácter", tipo: "select", opciones: ["Inicial", "Subsecuente"] },
      { id: "recomendaciones", etiqueta: "Recomendaciones", tipo: "textarea", ancho: true },
    ],
    cie: true,
    contenido: (c, x) => {
      const dias = Math.max(1, Number(c.dias) || 1);
      const inicio = c.desde ? new Date(`${c.desde}T12:00:00`) : new Date(x.creado);
      const fin = new Date(inicio.getTime() + (dias - 1) * 86400000);
      return h`
        <p>Hago constar que <strong>${x.paciente.nombre}</strong>${x.paciente.edad ? `, de ${x.paciente.edad} de edad,` : ""} fue valorado(a) en esta fecha y requiere <strong>${dias} ${dias === 1 ? "día" : "días"} de reposo</strong>, del ${fecha(inicio)} al ${fecha(fin)} inclusive.</p>
        ${par("Tipo", `${c.tipo}${c.caracter ? `, ${c.caracter.toLowerCase()}` : ""}`)}
        ${x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}
        ${bloque("Recomendaciones", c.recomendaciones)}`;
    },
  },
  referencia: {
    nombre: "Referencia o interconsulta",
    descripcion: "Envío a otra especialidad o unidad con resumen clínico.",
    titulo: "Hoja de referencia e interconsulta",
    campos: [
      { id: "destino", etiqueta: "Se refiere a (especialidad, médico o unidad)", tipo: "text", requerido: true },
      { id: "prioridad", etiqueta: "Prioridad", tipo: "select", opciones: ["Ordinaria", "Preferente", "Urgente"] },
      { id: "motivo", etiqueta: "Motivo de la referencia", tipo: "textarea", requerido: true, ancho: true },
      { id: "resumen", etiqueta: "Resumen clínico", tipo: "textarea", ancho: true },
      { id: "estudios", etiqueta: "Estudios realizados y resultados", tipo: "textarea", ancho: true },
      { id: "tratamiento", etiqueta: "Tratamiento actual", tipo: "textarea", ancho: true },
    ],
    cie: true,
    contenido: (c, x) => h`
      ${par("Se refiere a", c.destino)}${par("Prioridad", c.prioridad)}
      ${x.cie10.length ? par("Diagnóstico de envío", textoCie(x.cie10)) : ""}
      ${bloque("Motivo de la referencia", c.motivo)}${bloque("Resumen clínico", c.resumen)}
      ${bloque("Estudios realizados", c.estudios)}${bloque("Tratamiento actual", c.tratamiento)}
      <p class="chico">Agradeceré su valoración y la contrarreferencia con sus hallazgos y recomendaciones.</p>`,
  },
  laboratorio: {
    nombre: "Solicitud de laboratorio",
    descripcion: "Estudios de laboratorio con diagnóstico e indicaciones.",
    titulo: "Solicitud de estudios de laboratorio",
    campos: [
      { id: "estudios", etiqueta: "Estudios", tipo: "checks", opciones: LABORATORIO, ancho: true },
      { id: "otros", etiqueta: "Otros estudios", tipo: "textarea", ancho: true },
      { id: "indicaciones", etiqueta: "Indicaciones para el paciente", tipo: "text", ejemplo: "Ayuno de 8 a 12 horas", ancho: true },
    ],
    cie: true,
    contenido: (c, x) => h`
      ${x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}
      ${lista("Estudios solicitados", [...(c.estudios ?? []), ...String(c.otros ?? "").split("\n").filter((t) => t.trim())])}
      ${par("Indicaciones", c.indicaciones)}`,
  },
  gabinete: {
    nombre: "Solicitud de imagen y gabinete",
    descripcion: "Radiografía, ultrasonido, ECG, tomografía y otros.",
    titulo: "Solicitud de estudios de imagen y gabinete",
    campos: [
      { id: "estudios", etiqueta: "Estudios", tipo: "checks", opciones: GABINETE, ancho: true },
      { id: "region", etiqueta: "Región, lado y detalles", tipo: "textarea", ancho: true },
      { id: "pregunta", etiqueta: "Pregunta clínica / qué se busca", tipo: "textarea", ancho: true },
    ],
    cie: true,
    contenido: (c, x) => h`
      ${x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}
      ${lista("Estudios solicitados", c.estudios)}
      ${bloque("Región y detalles", c.region)}${bloque("Pregunta clínica", c.pregunta)}`,
  },
  consentimiento: {
    nombre: "Consentimiento informado",
    descripcion: "Carta de consentimiento para un procedimiento, con riesgos y alternativas.",
    titulo: "Carta de consentimiento bajo información",
    campos: [
      { id: "procedimiento", etiqueta: "Acto o procedimiento autorizado", tipo: "text", requerido: true, ancho: true },
      { id: "beneficios", etiqueta: "Beneficios esperados", tipo: "textarea", ancho: true },
      { id: "riesgos", etiqueta: "Riesgos y posibles complicaciones", tipo: "textarea", requerido: true, ancho: true },
      { id: "alternativas", etiqueta: "Alternativas", tipo: "textarea", ancho: true },
      { id: "responsable", etiqueta: "Nombre de quien firma (paciente, madre, padre o representante legal)", tipo: "text", ancho: true },
      { id: "testigo1", etiqueta: "Testigo 1", tipo: "text" },
      { id: "testigo2", etiqueta: "Testigo 2", tipo: "text" },
      { id: "lugar", etiqueta: "Lugar", tipo: "text" },
    ],
    cie: true,
    contenido: (c, x) => h`
      <p>${c.lugar ? `${c.lugar}, a ` : ""}${fecha(x.creado)}.</p>
      <p>Yo, <strong>${c.responsable || x.paciente.nombre}</strong>${c.responsable ? `, en representación de ${x.paciente.nombre},` : ""} declaro que el médico tratante me explicó en lenguaje claro y comprensible el diagnóstico, el procedimiento propuesto, sus beneficios, riesgos y alternativas, y que pude hacer todas las preguntas que consideré necesarias.</p>
      ${x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}
      ${par("Procedimiento autorizado", c.procedimiento)}
      ${bloque("Beneficios esperados", c.beneficios)}${bloque("Riesgos y posibles complicaciones", c.riesgos)}${bloque("Alternativas", c.alternativas)}
      <p>Autorizo al personal de salud para atender contingencias y urgencias derivadas del acto autorizado, atendiendo al principio de libertad prescriptiva. Sé que puedo revocar este consentimiento en cualquier momento antes del procedimiento.</p>
      <div class="hoja-firmas">
        <div><span class="hoja-firma-linea">${c.responsable || x.paciente.nombre}<br><span class="chico">Paciente o representante</span></span></div>
        ${c.testigo1 ? h`<div><span class="hoja-firma-linea">${c.testigo1}<br><span class="chico">Testigo</span></span></div>` : ""}
        ${c.testigo2 ? h`<div><span class="hoja-firma-linea">${c.testigo2}<br><span class="chico">Testigo</span></span></div>` : ""}
      </div>`,
  },
  resumen: {
    nombre: "Resumen clínico",
    descripcion: "Resumen del expediente para otro médico, aseguradora o el paciente.",
    titulo: "Resumen clínico",
    campos: [
      { id: "padecimiento", etiqueta: "Padecimiento actual", tipo: "textarea", ancho: true, requerido: true },
      { id: "antecedentes", etiqueta: "Antecedentes relevantes", tipo: "textarea", ancho: true, deFicha: true },
      { id: "evolucion", etiqueta: "Evolución y estudios", tipo: "textarea", ancho: true },
      { id: "tratamiento", etiqueta: "Tratamiento", tipo: "textarea", ancho: true },
      { id: "pronostico", etiqueta: "Pronóstico", tipo: "text", ancho: true },
    ],
    cie: true,
    contenido: (c, x) => h`
      ${x.cie10.length ? par("Diagnósticos", textoCie(x.cie10)) : ""}
      ${bloque("Padecimiento actual", c.padecimiento)}${bloque("Antecedentes relevantes", c.antecedentes)}
      ${bloque("Evolución y estudios", c.evolucion)}${bloque("Tratamiento", c.tratamiento)}${par("Pronóstico", c.pronostico)}`,
  },
  libre: {
    nombre: "Documento libre",
    descripcion: "Carta, constancia o informe con tu propio texto.",
    titulo: null,
    campos: [
      { id: "titulo", etiqueta: "Título del documento", tipo: "text", requerido: true, ancho: true, ejemplo: "Constancia de buena salud" },
      { id: "texto", etiqueta: "Texto", tipo: "textarea", requerido: true, ancho: true, alto: true },
    ],
    cie: true,
    contenido: (c, x) => h`${parrafos(c.texto)}${x.cie10.length ? par("Diagnóstico", textoCie(x.cie10)) : ""}`,
  },
};

export const tituloDocumento = (doc) => doc.titulo || PLANTILLAS[doc.plantilla]?.titulo || PLANTILLAS[doc.plantilla]?.nombre || "Documento médico";

/** Arma el contenido del documento guardado. Si la plantilla ya no existe, muestra los campos tal cual. */
export function contenidoDocumento(doc, { paciente, creado }) {
  const plantilla = PLANTILLAS[doc.plantilla];
  const contexto = { paciente: paciente ?? {}, creado, cie10: doc.cie10 ?? [] };
  if (!plantilla) return Object.entries(doc.campos ?? {}).map(([k, v]) => par(k, Array.isArray(v) ? v.join(", ") : v));
  return plantilla.contenido(doc.campos ?? {}, contexto);
}

/** Campos del formulario para una plantilla. */
export function camposPlantilla(id, valores = {}) {
  const plantilla = PLANTILLAS[id];
  const hoy = new Date().toISOString().slice(0, 10);
  return plantilla.campos.map((c) => {
    const nombre = `doc_${c.id}`;
    const valor = valores[c.id] ?? (c.hoy ? hoy : "");
    const clase = c.ancho ? "campo ancho" : "campo";
    if (c.tipo === "textarea") {
      return h`<label class="${clase}">${c.etiqueta}<textarea id="${nombre}" name="${nombre}" ${c.requerido ? "required" : ""} ${c.alto ? crudo('rows="10"') : ""} placeholder="${c.ejemplo ?? ""}">${valor}</textarea></label>`;
    }
    if (c.tipo === "select") {
      return h`<label class="${clase}">${c.etiqueta}<select id="${nombre}" name="${nombre}">${c.opciones.map((o) => h`<option ${o === valor ? "selected" : ""}>${o}</option>`)}</select></label>`;
    }
    if (c.tipo === "checks") {
      return h`<fieldset class="${clase} checks"><legend>${c.etiqueta}</legend><div class="rejilla-checks">${c.opciones.map(
        (o, i) => h`<label class="fila chico"><input type="checkbox" name="${nombre}" value="${o}" id="${nombre}-${i}"> ${o}</label>`,
      )}</div></fieldset>`;
    }
    const extra = c.tipo === "number" ? crudo(`min="${Number(c.min) || 0}" max="${Number(c.max) || 9999}"`) : "";
    return h`<label class="${clase}">${c.etiqueta}<input id="${nombre}" name="${nombre}" type="${c.tipo}" value="${valor}" placeholder="${c.ejemplo ?? ""}" ${c.requerido ? "required" : ""} ${extra}></label>`;
  });
}

/** Lee el formulario de una plantilla (las casillas se juntan en una lista). */
export function leerCampos(id, formulario) {
  const datos = new FormData(formulario);
  const salida = {};
  for (const c of PLANTILLAS[id].campos) {
    const nombre = `doc_${c.id}`;
    salida[c.id] = c.tipo === "checks" ? datos.getAll(nombre) : String(datos.get(nombre) ?? "").trim();
  }
  return salida;
}
