// Agenda: estados de la cita, mensajes para WhatsApp y archivo de calendario. La cita se cifra completa;
// el servidor solo recibe el día.

export const ESTADOS_CITA = {
  pendiente: { texto: "Por confirmar", clase: "alerta" },
  confirmada: { texto: "Confirmada", clase: "ok" },
  atendida: { texto: "Atendida", clase: "gris" },
  no_asistio: { texto: "No asistió", clase: "mal" },
  cancelada: { texto: "Cancelada", clase: "mal" },
};

export const TIPOS_CITA = [
  "Control de niño sano",
  "Consulta por enfermedad",
  "Primera consulta de recién nacido",
  "Seguimiento de prematuro",
  "Vacunación",
  "Certificado médico",
  "Consulta subsecuente",
  "Urgencia",
  "Otro",
];

export const METODOS_PAGO = ["Efectivo", "Transferencia", "Tarjeta en consultorio", "Mercado Pago", "Stripe", "PayPal", "Otro"];

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

const dos = (n) => String(n).padStart(2, "0");
export const textoDia = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
export const deTexto = (t) => {
  const [a, m, d] = String(t).split("-").map(Number);
  return new Date(a, m - 1, d, 12);
};
export const hoyTexto = () => textoDia(new Date());
export function sumarDias(t, n) {
  const f = deTexto(t);
  f.setDate(f.getDate() + n);
  return textoDia(f);
}
export const lunesDe = (t) => sumarDias(t, -((deTexto(t).getDay() + 6) % 7));
export const fechaLarga = (t) => {
  const f = deTexto(t);
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
};
export const fechaMedia = (t) => {
  const f = deTexto(t);
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`;
};

/** Número para wa.me: solo dígitos; si son 10 (México), se antepone 52. */
export function numeroWhatsApp(telefono) {
  let d = String(telefono ?? "").replace(/\D/g, "");
  if (d.length === 10) d = `52${d}`;
  return d.length >= 11 && d.length <= 15 ? d : "";
}

export const enlaceWhatsApp = (telefono, texto) => {
  const n = numeroWhatsApp(telefono);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : "";
};

export const pesosMx = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: Number(n) % 1 ? 2 : 0 }).format(Number(n) || 0);

/** Mensajes listos para enviar. El médico los ve en WhatsApp antes de mandarlos. */
export function mensaje(tipo, { cita, consultorio, medico, liga }) {
  const tutor = cita.tutor ? ` ${cita.tutor}` : "";
  const paciente = cita.nombre || "su paciente";
  const quien = medico ? `el consultorio de ${medico}` : consultorio;
  const cuando = cita.dia === sumarDias(hoyTexto(), 1) ? "mañana" : `el ${fechaMedia(cita.dia)}`;
  switch (tipo) {
    case "confirmacion":
      return `Hola${tutor}, le saluda ${quien}. Le confirmamos la cita de ${paciente} el ${fechaMedia(cita.dia)} a las ${cita.hora}. Responda SÍ para confirmar o escríbanos para reprogramar.`;
    case "recordatorio":
      return `Hola${tutor}, le recordamos la cita de ${paciente} ${cuando} a las ${cita.hora} en ${consultorio}. ¡Los esperamos!`;
    case "seguimiento":
      return `Hola${tutor}, ¿cómo sigue ${paciente}? En ${consultorio} queremos saber cómo ha evolucionado después de la consulta del ${fechaMedia(cita.dia)}. Si tiene dudas o algún dato de alarma, responda este mensaje.`;
    case "pago":
      return `Hola${tutor}, para apartar la cita de ${paciente} el ${fechaMedia(cita.dia)} a las ${cita.hora}, puede pagar ${pesosMx(cita.costo)} en esta liga: ${liga}`;
    default:
      return "";
  }
}

/** Archivo .ics para que la cita entre al calendario del médico. Va sin datos del paciente más que su nombre. */
export function archivoCalendario(cita, consultorio) {
  const [h, m] = String(cita.hora || "09:00").split(":").map(Number);
  const inicio = deTexto(cita.dia);
  inicio.setHours(h, m, 0, 0);
  const fin = new Date(inicio.getTime() + (Number(cita.duracion) || 30) * 60000);
  const local = (f) => `${f.getFullYear()}${dos(f.getMonth() + 1)}${dos(f.getDate())}T${dos(f.getHours())}${dos(f.getMinutes())}00`;
  const escapar = (t) => String(t ?? "").replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NUVORA//Agenda//ES",
    "BEGIN:VEVENT",
    `UID:${cita.id}@nuvora`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${local(inicio)}`,
    `DTEND:${local(fin)}`,
    `SUMMARY:${escapar(`${cita.nombre || "Cita"}: ${cita.tipo || "consulta"}`)}`,
    `LOCATION:${escapar(consultorio)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
