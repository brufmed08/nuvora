// Servidor en memoria para la demostración. Replica las reglas del servidor real con datos ficticios:
// recibe y guarda texto cifrado de verdad, y el panel de soporte recibe solo lo que recibe en producción.
import { ErrorApi } from "../public/js/api.js";
import * as cripto from "../public/js/cripto.js";

const BASE = ["notas", "recetas", "marca", "exportar", "bitacora", "agenda"];
const COMPLETO = [...BASE, "crecimiento", "familia", "pediatria", "hospital"];
const PLANES = {
  esencial: { nombre: "Esencial", precios: { mensual: 34900, anual: 349000 }, medicos: 1, asistentes: 1, modulos: BASE },
  profesional: { nombre: "Profesional", precios: { mensual: 54900, anual: 549000 }, medicos: 1, asistentes: 2, modulos: COMPLETO },
  clinica: { nombre: "Clínica", precios: { mensual: 149000, anual: 1490000 }, medicos: 5, asistentes: 5, modulos: COMPLETO },
};

const dias = (n) => new Date(Date.now() - n * 86400000).toISOString();
const dos = (n) => String(n).padStart(2, "0");
const local = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
/** Fecha local AAAA-MM-DD de hace n días (negativo: en el futuro). */
const fechaIso = (n) => local(new Date(Date.now() - n * 86400000));

export async function crearServidorDemo() {
  const par = await cripto.nuevoParSoporte();
  const tk = cripto.nuevaLlaveConsultorio();
  const llave = await cripto.importarLlaveConsultorio(tk);
  const ID_CONSULTORIO = "11111111-1111-4111-8111-111111111111";
  const ID_TITULAR = "22222222-2222-4222-8222-222222222222";
  const privadaSoporte = await cripto.importarPrivadaSoporte(par.privadaBytes);

  const consultorio = {
    id: ID_CONSULTORIO,
    nombre: "Consultorio de demostración",
    plan: "profesional",
    plan_nombre: "Profesional",
    ciclo: "mensual",
    estado: "activo",
    puede_escribir: true,
    renovacion: "automatica",
    pagado_hasta: new Date(Date.now() + 22 * 86400000).toISOString(),
    marca: {
      color_primario: "#2066B3",
      color_acento: "#E57C58",
      medico_nombre: "Dra. Elena Ejemplo",
      especialidad: "Pediatría y neonatología",
      cedulas: "0000000 / 0000001",
      institucion: "Datos ficticios",
      domicilio: "Calle Ejemplo 123, Ciudad de muestra",
      telefono: "000 000 0000",
      costo_consulta: 900,
      liga_pago: "https://pagos.ejemplo.test/consulta",
      whatsapp: "000 000 0000",
    },
    modulos: PLANES.profesional.modulos,
    limites: { medicos: 1, asistentes: 2 },
  };
  const otroConsultorio = { id: "33333333-3333-4333-8333-333333333333", nombre: "Clínica Ficticia del Norte", plan: "clinica", plan_nombre: "Clínica", ciclo: "anual", estado: "activo", pagado_hasta: new Date(Date.now() + 200 * 86400000).toISOString(), contacto_email: "contacto@clinica-ficticia.test", n_pacientes: 0 };

  const usuario = { id: ID_TITULAR, email: "elena@consultorio-ejemplo.test", nombre: "Dra. Elena Ejemplo", rol: "titular", cedula: "0000000", debe_cambiar: false };
  const usuarios = [{ ...usuario, ultimo_acceso: dias(0), creado_en: dias(120), desactivado_en: null }];
  const pacientes = [];
  const registros = [];
  const citas = [];
  const bitacora = [];
  const bitacoraSoporte = [];
  const pagos = [
    { monto_centavos: 54900, moneda: "MXN", metodo: "credit", periodo_hasta: new Date(Date.now() + 22 * 86400000).toISOString(), pagado_en: dias(8), cfdi_estado: "emitido" },
    { monto_centavos: 54900, moneda: "MXN", metodo: "bank_transfer", periodo_hasta: dias(8), pagado_en: dias(38), cfdi_estado: "emitido" },
  ];

  const registrarBitacora = (accion, en = new Date().toISOString(), nombre = usuario.nombre) => bitacora.unshift({ accion, en, usuario: nombre });

  async function sembrarPaciente(datos) {
    const id = cripto.nuevoId();
    const nombre = [datos.nombres, datos.apellido1, datos.apellido2].filter(Boolean).join(" ");
    pacientes.push({
      id,
      cifrado: await cripto.cifrarJson(llave, datos, cripto.contexto(ID_CONSULTORIO, "paciente", id)),
      nombre_sellado: await cripto.sellarNombre(par.publica, nombre),
      ultima_consulta_en: null,
      ultima_receta_en: null,
      creado_en: dias(100),
      actualizado_en: dias(100),
    });
    return id;
  }

  async function sembrarRegistro(pacienteId, tipo, contenido, hace, idFijo) {
    const id = idFijo ?? cripto.nuevoId();
    const creado = dias(hace);
    registros.push({
      id,
      paciente_id: pacienteId,
      tipo,
      cifrado: await cripto.cifrarJson(llave, contenido, cripto.contexto(ID_CONSULTORIO, tipo, id)),
      autor_id: ID_TITULAR,
      sello: Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join(""),
      anulado_en: null,
      creado_en: creado,
    });
    const p = pacientes.find((x) => x.id === pacienteId);
    if (tipo === "consulta" && (!p.ultima_consulta_en || creado > p.ultima_consulta_en)) p.ultima_consulta_en = creado;
    if (tipo === "receta" && (!p.ultima_receta_en || creado > p.ultima_receta_en)) p.ultima_receta_en = creado;
    return id;
  }

  const autor = { autor_nombre: "Dra. Elena Ejemplo", autor_cedula: "0000000" };

  async function visita(pacienteId, hace, nota, medidas, medicamentos) {
    const signos = { ...medidas };
    const idNota = await sembrarRegistro(pacienteId, "consulta", { ...autor, ...nota, signos }, hace);
    if (medicamentos) {
      await sembrarRegistro(pacienteId, "receta", { ...autor, consulta_id: idNota, medicamentos, diagnostico: nota.diagnosticos, indicaciones: nota.plan, peso: medidas.peso }, hace);
    }
    if (medidas.peso || medidas.talla || medidas.pc) {
      await sembrarRegistro(pacienteId, "somatometria", { peso: medidas.peso, talla: medidas.talla, pc: medidas.pc, fecha: dias(hace) }, hace);
    }
  }

  // Paciente con antecedente de prematurez, para ver la edad corregida en la curva.
  const mateo = await sembrarPaciente({ nombres: "Mateo", apellido1: "Castro", apellido2: "Núñez", nacimiento: fechaIso(300), sexo: "M", semanas: "33", tutor: "Lucía Núñez", telefono: "000 111 2222", alergias: "", antecedentes: "Prematuro de 33 semanas, sin ventilación mecánica." });
  await visita(mateo, 270, { motivo: "Primera consulta tras el alta", evolucion: "Alimentación con leche materna y fórmula de transición.", exploracion: "Activo, reactivo, sin datos de dificultad respiratoria.", diagnosticos: "Recién nacido prematuro en seguimiento", plan: "Vigilar ganancia de peso." }, { peso: "2.45", talla: "45.5", pc: "32.5" });
  await visita(mateo, 210, { motivo: "Control de crecimiento", evolucion: "Buen apetito, sin vómito.", exploracion: "Sin alteraciones.", diagnosticos: "Crecimiento adecuado para edad corregida", plan: "Continuar lactancia." }, { peso: "4.30", talla: "53.0", pc: "37.0" });
  await visita(mateo, 150, { motivo: "Control de crecimiento", evolucion: "Sostiene la cabeza.", exploracion: "Sin alteraciones.", diagnosticos: "Crecimiento adecuado para edad corregida", plan: "Vitamina D, seguimiento en dos meses." }, { peso: "5.80", talla: "59.5", pc: "40.0" }, [{ nombre: "Colecalciferol", presentacion: "gotas 400 UI/ml", dosis: "1 ml", via: "oral", frecuencia: "cada 24 horas", duracion: "60 días" }]);
  await visita(mateo, 90, { motivo: "Control de crecimiento", evolucion: "Inicia alimentación complementaria.", exploracion: "Sin alteraciones.", diagnosticos: "Crecimiento adecuado para edad corregida", plan: "Orientación alimentaria." }, { peso: "7.10", talla: "65.0", pc: "42.5" });
  await visita(mateo, 12, { motivo: "Control de crecimiento", evolucion: "Se sienta sin apoyo.", exploracion: "Sin alteraciones.", diagnosticos: "Crecimiento adecuado para edad corregida", plan: "Continuar seguimiento." }, { peso: "8.25", talla: "70.5", pc: "44.5" });

  const valeria = await sembrarPaciente({ nombres: "Valeria", apellido1: "Mendoza", apellido2: "Ruiz", nacimiento: fechaIso(830), sexo: "F", tutor: "Andrea Ruiz", telefono: "000 333 4444", alergias: "Penicilina", antecedentes: "Sin hospitalizaciones." });
  await visita(valeria, 5, { motivo: "Tos y fiebre de dos días", evolucion: "Fiebre de hasta 38.5 °C, buena tolerancia a líquidos.", exploracion: "Faringe hiperémica, sin dificultad respiratoria.", diagnosticos: "Faringoamigdalitis aguda", plan: "Líquidos abundantes y vigilar signos de alarma." }, { peso: "12.4", talla: "88.0", pc: "47.5", temperatura: "38.1", sat: "97" }, [{ nombre: "Paracetamol", presentacion: "suspensión 160 mg/5 ml", dosis: "5.5 ml", via: "oral", frecuencia: "cada 6 horas si hay fiebre", duracion: "3 días" }]);

  for (const [nombres, apellido1, apellido2, nacDias, sexo, hace] of [
    ["Regina", "Soto", "Ibarra", 1500, "F", 21],
    ["Emiliano", "Torres", "Vega", 95, "M", 3],
    ["Camila", "Rojas", "León", 640, "F", 44],
    ["Diego", "Salas", "Ortega", 1100, "M", 67],
  ]) {
    const id = await sembrarPaciente({ nombres, apellido1, apellido2, nacimiento: fechaIso(nacDias), sexo, tutor: "Responsable de ejemplo" });
    await visita(id, hace, { motivo: "Control del niño sano", evolucion: "Sin síntomas.", exploracion: "Sin alteraciones.", diagnosticos: "Niño sano", plan: "Cita de seguimiento." }, {});
  }

  async function vacuna(pacienteId, id, nombre, dosis, hace) {
    await sembrarRegistro(pacienteId, "vacuna", { ...autor, vacuna: id, nombre, dosis, fecha: fechaIso(hace), lote: `L${String(1000 + hace).slice(-4)}` }, hace);
  }
  async function signos(pacienteId, hace, valores) {
    await sembrarRegistro(pacienteId, "somatometria", { ...autor, fecha: dias(hace), ...valores }, hace);
  }
  const documento = (pacienteId, plantilla, titulo, campos, hace, cie10 = []) => sembrarRegistro(pacienteId, "documento", { ...autor, plantilla, titulo, campos, cie10 }, hace);

  // Mateo: cartilla al corriente hasta los 7 meses y una prueba EDI con edad corregida.
  for (const [id, nombre, dosis, hace] of [
    ["bcg", "BCG", 1, 299], ["hepatitis_b", "Hepatitis B", 1, 300],
    ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 1, 238], ["rotavirus", "Rotavirus", 1, 238], ["neumococo", "Neumocócica conjugada", 1, 238],
    ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 2, 177], ["rotavirus", "Rotavirus", 2, 177], ["neumococo", "Neumocócica conjugada", 2, 177],
    ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 3, 116], ["influenza", "Influenza", 1, 116], ["covid19", "COVID-19", 1, 116],
    ["influenza", "Influenza", 2, 86],
  ]) await vacuna(mateo, id, nombre, dosis, hace);
  await sembrarRegistro(mateo, "desarrollo", {
    ...autor, prueba: "EDI", fecha: fechaIso(12), grupo: 6, dias_cronologica: 288, dias_corregida: 239, corregida: true,
    areas: { mg: "verde", mf: "verde", le: "amarillo", so: "verde", co: "verde" }, neuro: "verde", alarma: "verde", alertas: 0, frb: 1,
    resultado_sugerido: { color: "amarillo", texto: "Rezago en el desarrollo", razones: ["Área en amarillo: Lenguaje"] },
    resultado: { color: "amarillo", texto: "Rezago en el desarrollo" },
    observaciones: "Balbuceo escaso para su edad corregida.", plan: "Estimulación del lenguaje en casa y nueva evaluación en 3 meses.",
  }, 12);
  await signos(mateo, 12, { fc: "128", fr: "34", temperatura: "36.7", sat: "98" });

  // Valeria: le falta la hepatitis A de los 18 meses.
  for (const [id, nombre, dosis, hace] of [
    ["bcg", "BCG", 1, 830], ["hepatitis_b", "Hepatitis B", 1, 830],
    ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 1, 769], ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 2, 708], ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 3, 647], ["hexavalente", "Hexavalente acelular (DPaT, VIP, Hib, HB)", 4, 282],
    ["rotavirus", "Rotavirus", 1, 769], ["rotavirus", "Rotavirus", 2, 708],
    ["neumococo", "Neumocócica conjugada", 1, 769], ["neumococo", "Neumocócica conjugada", 2, 708], ["neumococo", "Neumocócica conjugada", 3, 464],
    ["influenza", "Influenza", 1, 647], ["influenza", "Influenza", 2, 617], ["covid19", "COVID-19", 1, 647], ["covid19", "COVID-19", 2, 617],
    ["srp", "SRP (sarampión, rubéola y parotiditis)", 1, 464], ["srp", "SRP (sarampión, rubéola y parotiditis)", 2, 282],
  ]) await vacuna(valeria, id, nombre, dosis, hace);
  await signos(valeria, 5, { fc: "148", fr: "32", temperatura: "38.1", sat: "97", peso: "12.4" });

  // Recién nacido prematuro internado en la UCIN.
  const nacRn = fechaIso(6);
  const rn = await sembrarPaciente({
    nombres: "Recién nacido", apellido1: "Pérez", apellido2: "Gómez", nacimiento: nacRn, sexo: "M", semanas: "34",
    peso_nacer: "2.100", talla_nacer: "44", pc_nacer: "31", hora_nacimiento: "04:35", via_nacimiento: "Cesárea", lugar_nacimiento: "Hospital de ejemplo",
    apgar1: "7", apgar5: "9", tutor: "Mariana Gómez Ruiz", telefono: "000 555 6666",
    perinatales: "Nacimiento a las 34 semanas de gestación por cesárea. Peso 2100 g, longitud 44 cm, perímetro cefálico 31 cm. Apgar 7/9.",
    hospital: { servicio: "UCIN", cama: "3", ingreso: nacRn },
  });
  await sembrarRegistro(rn, "somatometria", { ...autor, fecha: `${nacRn}T11:35:00.000Z`, peso: "2.100", talla: "44", pc: "31", notas: "Medidas al nacer" }, 6);
  await documento(rn, "nacimiento", "Nota de nacimiento", { fecha: nacRn, hora: "04:35", lugar: "Hospital de ejemplo", via: "Cesárea", indicacion: "Preeclampsia materna", madre: "Mariana Gómez Ruiz", sexo: "Masculino", semanas: "34", apgar1: "7", apgar5: "9", silverman: "2", peso: "2100", talla: "44", pc: "31", reanimacion: "Pasos iniciales; CPAP por quejido.", plan: "Ingreso a UCIN.", pronostico: "Reservado a evolución" }, 6, [{ c: "P073", d: "Otros recién nacidos pretérmino" }]);
  await documento(rn, "ingreso", "Nota de ingreso hospitalario", { fecha: nacRn, hora: "05:10", servicio: "UCIN", cama: "3", signos: "FC 160, FR 64, Temp 36.4 °C, SatO₂ 92% con CPAP", resumen: "Recién nacido pretérmino de 34 semanas con dificultad respiratoria leve.", tratamiento: "CPAP 5 cmH₂O, ayuno, soluciones.", pronostico: "Reservado a evolución" }, 6, [{ c: "P073", d: "Otros recién nacidos pretérmino" }, { c: "P221", d: "Taquipnea transitoria del recién nacido" }]);
  await documento(rn, "evolucion_hosp", "Nota de evolución hospitalaria", { fecha: fechaIso(1), hora: "08:00", dia_estancia: "6", cama: "3", evolucion: "Sin apoyo ventilatorio desde ayer. Tolera vía oral.", tratamiento: "Leche materna 20 ml cada 3 horas.", pronostico: "Bueno" }, 1, [{ c: "P073", d: "Otros recién nacidos pretérmino" }]);
  await signos(rn, 0, { peso: "2.080", fc: "152", fr: "48", temperatura: "36.8", sat: "96" });
  await vacuna(rn, "hepatitis_b", "Hepatitis B", 1, 6);

  // Recién nacida de término, ya en casa.
  const sofia = await sembrarPaciente({
    nombres: "Sofía", apellido1: "Lara", apellido2: "Díaz", nacimiento: fechaIso(10), sexo: "F", semanas: "39", peso_nacer: "3.250", talla_nacer: "50",
    hora_nacimiento: "13:20", via_nacimiento: "Parto eutócico", apgar1: "8", apgar5: "9", tutor: "Daniela Díaz", telefono: "000 777 8888",
    egresos: [{ servicio: "Alojamiento conjunto", cama: "12", ingreso: fechaIso(10), egreso: fechaIso(8), motivo: "Alta por buena evolución" }],
  });
  await sembrarRegistro(sofia, "somatometria", { ...autor, fecha: `${fechaIso(10)}T20:20:00.000Z`, peso: "3.250", talla: "50", pc: "34.5", notas: "Medidas al nacer" }, 10);
  await vacuna(sofia, "bcg", "BCG", 1, 9);
  await vacuna(sofia, "hepatitis_b", "Hepatitis B", 1, 10);

  // Agenda de hoy, mañana y días anteriores: se cifra igual que en el servidor real.
  async function cita(dia, datos) {
    const id = cripto.nuevoId();
    citas.push({ id, dia, cifrado: await cripto.cifrarJson(llave, datos, cripto.contexto(ID_CONSULTORIO, "cita", id)), creado_en: dias(1), actualizado_en: dias(1), eliminado_en: null });
  }
  const pagado = (hace, metodo, monto = 900) => ({ estado: "pagado", metodo, monto, referencia: `REF-${1000 + hace}`, fecha: dias(hace) });
  await cita(fechaIso(0), { paciente_id: valeria, nombre: "Valeria Mendoza Ruiz", tutor: "Andrea Ruiz", telefono: "000 333 4444", tipo: "Consulta subsecuente", hora: "10:00", duracion: 30, costo: 900, estado: "confirmada", pago: pagado(1, "Mercado Pago") });
  await cita(fechaIso(0), { paciente_id: mateo, nombre: "Mateo Castro Núñez", tutor: "Lucía Núñez", telefono: "000 111 2222", tipo: "Seguimiento de prematuro", hora: "11:30", duracion: 30, costo: 900, estado: "pendiente", pago: { estado: "pendiente" } });
  await cita(fechaIso(0), { paciente_id: null, nombre: "Bebé de Laura Méndez", tutor: "Laura Méndez", telefono: "000 999 0000", tipo: "Primera consulta de recién nacido", hora: "17:00", duracion: 45, costo: 1100, estado: "pendiente", pago: { estado: "pendiente" } });
  await cita(fechaIso(-1), { paciente_id: sofia, nombre: "Sofía Lara Díaz", tutor: "Daniela Díaz", telefono: "000 777 8888", tipo: "Primera consulta de recién nacido", hora: "09:30", duracion: 45, costo: 1100, estado: "confirmada", pago: { estado: "pendiente" } });
  await cita(fechaIso(-1), { paciente_id: null, nombre: "Regina Soto Ibarra", tutor: "Responsable de ejemplo", telefono: "000 222 3333", tipo: "Control de niño sano", hora: "12:00", duracion: 30, costo: 900, estado: "pendiente", pago: { estado: "pendiente" } });
  await cita(fechaIso(1), { paciente_id: null, nombre: "Camila Rojas León", tutor: "Responsable de ejemplo", telefono: "000 444 5555", tipo: "Vacunación", hora: "16:00", duracion: 20, costo: 600, estado: "atendida", pago: { estado: "pendiente" } });
  await cita(fechaIso(3), { paciente_id: null, nombre: "Diego Salas Ortega", tutor: "Responsable de ejemplo", telefono: "000 666 7777", tipo: "Consulta por enfermedad", hora: "18:00", duracion: 30, costo: 900, estado: "atendida", pago: pagado(3, "Efectivo") });
  await cita(fechaIso(6), { paciente_id: mateo, nombre: "Mateo Castro Núñez", tutor: "Lucía Núñez", telefono: "000 111 2222", tipo: "Control de niño sano", hora: "10:30", duracion: 30, costo: 900, estado: "atendida", seguimiento: dias(5), pago: pagado(6, "Transferencia") });

  registrarBitacora("cuenta_pagada", dias(120));
  registrarBitacora("marca_actualizada", dias(119));
  registrarBitacora("consulta_creada", dias(5));
  registrarBitacora("receta_creada", dias(5));
  bitacoraSoporte.unshift({ accion: "consulto_lista_de_pacientes", motivo: "Ticket 118: la doctora pidió confirmar que su última consulta se guardó", soporte_nombre: "Agente de ejemplo", en: dias(2) });

  const resumen = () => ({ ...consultorio });
  const sesion = () => ({ usuario, consultorio: resumen(), kdf_sal: "", kdf_iter: 0, tk_envuelta: "" });
  const contactoDemo = "elena@consultorio-ejemplo.test";

  const rutas = [
    ["GET", /^\/api\/config$/, () => ({ soporte_llave_publica: par.publica, pagos_modo: "demo", planes: PLANES })],
    ["GET", /^\/api\/sesion$/, () => sesion()],
    ["POST", /^\/api\/auth\/salir$/, () => ({ ok: true })],
    ["GET", /^\/api\/consultorio$/, () => ({ consultorio: resumen() })],
    [
      "PUT",
      /^\/api\/consultorio$/,
      (_, c) => {
        consultorio.nombre = c.nombre;
        consultorio.marca = c.marca;
        registrarBitacora("marca_actualizada");
        return { consultorio: resumen() };
      },
    ],
    ["PUT", /^\/api\/recuperacion$/, () => ({ ok: true })],
    ["GET", /^\/api\/usuarios$/, () => ({ usuarios })],
    [
      "POST",
      /^\/api\/usuarios$/,
      (_, c) => {
        const limite = c.rol === "medico" ? consultorio.limites.medicos : consultorio.limites.asistentes;
        const actuales = usuarios.filter((u) => !u.desactivado_en && (c.rol === "medico" ? u.rol !== "asistente" : u.rol === "asistente")).length;
        if (actuales >= limite) throw new ErrorApi(403, "limite_plan", "Tu plan no incluye más usuarios de ese rol.");
        const u = { id: cripto.nuevoId(), email: c.email, nombre: c.nombre, rol: c.rol, cedula: c.cedula, debe_cambiar: true, desactivado_en: null, ultimo_acceso: null, creado_en: new Date().toISOString() };
        usuarios.push(u);
        registrarBitacora("usuario_creado");
        return { usuario: u };
      },
    ],
    [
      "PATCH",
      /^\/api\/usuarios\/([^/]+)$/,
      ([id], c) => {
        const u = usuarios.find((x) => x.id === id);
        if (c.desactivar) u.desactivado_en = new Date().toISOString();
        else if (c.activar) u.desactivado_en = null;
        registrarBitacora(c.desactivar ? "usuario_desactivado" : c.activar ? "usuario_reactivado" : "contrasena_restablecida");
        return { ok: true };
      },
    ],
    ["GET", /^\/api\/pacientes(\?.*)?$/, () => ({ pacientes: pacientes.map(({ nombre_sellado, ...p }) => p), siguiente: null })],
    [
      "POST",
      /^\/api\/pacientes$/,
      (_, c) => {
        const ahora = new Date().toISOString();
        const fila = { id: c.id, cifrado: c.cifrado, nombre_sellado: c.nombre_sellado, ultima_consulta_en: null, ultima_receta_en: null, creado_en: ahora, actualizado_en: ahora };
        pacientes.push(fila);
        registrarBitacora("paciente_creado");
        const { nombre_sellado, ...publico } = fila;
        return { paciente: publico };
      },
    ],
    [
      "PUT",
      /^\/api\/pacientes\/([^/]+)$/,
      ([id], c) => {
        const p = pacientes.find((x) => x.id === id);
        p.cifrado = c.cifrado;
        p.nombre_sellado = c.nombre_sellado;
        p.actualizado_en = new Date().toISOString();
        registrarBitacora("paciente_actualizado");
        const { nombre_sellado, ...publico } = p;
        return { paciente: publico };
      },
    ],
    [
      "GET",
      /^\/api\/pacientes\/([^/]+)\/registros$/,
      ([id]) => {
        registrarBitacora("expediente_abierto");
        return { registros: registros.filter((r) => r.paciente_id === id).sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1)) };
      },
    ],
    [
      "POST",
      /^\/api\/pacientes\/([^/]+)\/registros$/,
      ([id], c) => {
        const ahora = new Date().toISOString();
        const creados = c.registros.map((r) => {
          const fila = { ...r, paciente_id: id, autor_id: ID_TITULAR, sello: cripto.nuevoId().replace(/-/g, ""), anulado_en: null, creado_en: ahora };
          registros.push(fila);
          const p = pacientes.find((x) => x.id === id);
          if (r.tipo === "consulta") p.ultima_consulta_en = ahora;
          if (r.tipo === "receta") p.ultima_receta_en = ahora;
          registrarBitacora(`${r.tipo}_creada`);
          return fila;
        });
        return { registros: creados };
      },
    ],
    [
      "POST",
      /^\/api\/registros\/([^/]+)\/anular$/,
      ([id]) => {
        registros.find((r) => r.id === id).anulado_en = new Date().toISOString();
        registrarBitacora("registro_anulado");
        return { ok: true };
      },
    ],
    [
      "GET",
      /^\/api\/citas\?(.*)$/,
      ([consulta]) => {
        const q = new URLSearchParams(consulta);
        const desde = q.get("desde");
        const hasta = q.get("hasta");
        return { citas: citas.filter((c) => !c.eliminado_en && c.dia >= desde && c.dia <= hasta).map(({ eliminado_en, ...c }) => c) };
      },
    ],
    [
      "POST",
      /^\/api\/citas$/,
      (_, c) => {
        const ahora = new Date().toISOString();
        const fila = { id: c.id, dia: c.dia, cifrado: c.cifrado, creado_en: ahora, actualizado_en: ahora, eliminado_en: null };
        citas.push(fila);
        registrarBitacora("cita_creada");
        const { eliminado_en, ...publico } = fila;
        return { cita: publico };
      },
    ],
    [
      "PUT",
      /^\/api\/citas\/([^/]+)$/,
      ([id], c) => {
        const fila = citas.find((x) => x.id === id && !x.eliminado_en);
        if (!fila) throw new ErrorApi(404, "no_encontrado", "No encontramos esta cita.");
        fila.dia = c.dia;
        fila.cifrado = c.cifrado;
        fila.actualizado_en = new Date().toISOString();
        registrarBitacora("cita_actualizada");
        const { eliminado_en, ...publico } = fila;
        return { cita: publico };
      },
    ],
    [
      "DELETE",
      /^\/api\/citas\/([^/]+)$/,
      ([id]) => {
        const fila = citas.find((x) => x.id === id && !x.eliminado_en);
        if (!fila) throw new ErrorApi(404, "no_encontrado", "No encontramos esta cita.");
        fila.eliminado_en = new Date().toISOString();
        registrarBitacora("cita_eliminada");
        return { ok: true };
      },
    ],
    ["POST", /^\/api\/familia$/, () => (registrarBitacora("enlace_familia_creado"), { ok: true })],
    ["GET", /^\/api\/bitacora$/, () => ({ internos: bitacora.slice(0, 200), soporte: bitacoraSoporte })],
    ["GET", /^\/api\/cuenta$/, () => ({ consultorio: resumen(), pagos, datos_fiscales: null })],
    [
      "POST",
      /^\/api\/cuenta\/renovar$/,
      () => {
        throw new ErrorApi(400, "demo", "En esta demostración no se realizan cobros.");
      },
    ],
    [
      "GET",
      /^\/api\/soporte\/consultorios(\?.*)?$/,
      (_, __, ruta) => {
        const q = decodeURIComponent(new URLSearchParams(ruta.split("?")[1] ?? "").get("q") ?? "").toLowerCase();
        const propio = { id: ID_CONSULTORIO, nombre: consultorio.nombre, plan: consultorio.plan, plan_nombre: consultorio.plan_nombre, ciclo: consultorio.ciclo, estado: consultorio.estado, pagado_hasta: consultorio.pagado_hasta, contacto_email: contactoDemo, n_pacientes: pacientes.length };
        return { consultorios: [propio, otroConsultorio].filter((c) => `${c.nombre} ${c.contacto_email}`.toLowerCase().includes(q)) };
      },
    ],
    [
      "POST",
      /^\/api\/soporte\/consultorios\/([^/]+)\/pacientes$/,
      ([id], c) => {
        if (!c.motivo || c.motivo.trim().length < 5) throw new ErrorApi(400, "dato_invalido", "Motivo: escribe al menos 5 caracteres.");
        if (id !== ID_CONSULTORIO) {
          return { pacientes: [] };
        }
        bitacoraSoporte.unshift({ accion: "consulto_lista_de_pacientes", motivo: c.motivo, soporte_nombre: "Agente de ejemplo", en: new Date().toISOString() });
        return { pacientes: pacientes.map((p) => ({ id: p.id, nombre_sellado: p.nombre_sellado, ultima_consulta_en: p.ultima_consulta_en, ultima_receta_en: p.ultima_receta_en })) };
      },
    ],
    ["GET", /^\/api\/soporte\/metricas$/, () => ({ activos: 2, total: 2, ingreso_mensual_recurrente_centavos: 54900 + Math.round(1490000 / 12), pagos: [{ mes: dias(8).slice(0, 7), pagos: 1, centavos: 54900 }, { mes: dias(38).slice(0, 7), pagos: 2, centavos: 54900 + 1490000 }], altas_por_origen: [{ origen: "colega", altas: 1 }, { origen: "congreso-ejemplo", altas: 1 }], fundadores: 1 })],
    ["GET", /^\/api\/soporte\/fundadores$/, () => ({ fundadores: [{ nombre: "Dra. Ejemplo Ficticia", email: "dra.ejemplo@ejemplo.test", especialidad: "Pediatría", ciudad: "Ciudad de ejemplo", origen: "congreso-ejemplo", creado_en: dias(12) }] })],
    ["POST", /^\/api\/soporte\/salir$/, () => ({ ok: true })],
  ];

  async function atender(metodo, ruta, cuerpo) {
    for (const [m, patron, trabajo] of rutas) {
      if (m !== metodo) continue;
      const coincidencia = patron.exec(ruta);
      if (coincidencia) {
        const copia = cuerpo === undefined ? undefined : JSON.parse(JSON.stringify(cuerpo));
        return JSON.parse(JSON.stringify(trabajo(coincidencia.slice(1), copia, ruta)));
      }
    }
    throw new ErrorApi(404, "no_encontrado", "Esta función no está disponible en la demostración.");
  }

  return {
    atender,
    sesion,
    tk,
    privadaSoporte,
    usuarioSoporte: { id: "agente", email: "agente@ejemplo.test", nombre: "Agente de ejemplo", rol: "administrador", debe_cambiar: false },
    tablas: () => ({ pacientes, registros, citas: citas.filter((c) => !c.eliminado_en) }),
  };
}
