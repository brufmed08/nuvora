// Expediente del consultorio. Todo lo clínico se cifra y descifra aquí, en el navegador.
// Aspecto y módulos del expediente del consultorio del Dr. Bruno Fernández: barra lateral, Inicio, Agenda,
// Pacientes, Hospital y UCIN, Nacimientos, Cobros y Normatividad.
import { api, ErrorApi, esDemo } from "./api.js";
import * as cripto from "./cripto.js";
import { OPCIONES_INDICADOR, dibujarCurva, medidasDesdeRegistros, ultimosPuntajes } from "./crecimiento.js";
import { conectarFilaMedicamento, listasReceta, panelGuias, selectorCie, textoCie, totalMedicamentos } from "./clinica.js";
import { GRUPOS_DOCUMENTO, PLANTILLAS, camposPlantilla, contenidoDocumento, leerCampos, tituloDocumento } from "./documentos.js";
import { FUENTES, OPCIONES_MARCA, hojaDocumento, hojaReceta } from "./receta.js";
import { icono } from "./iconos.js";
import { ESQUEMA, FUENTE_ESQUEMA, URL_ESQUEMA, cartilla, nombreDosis } from "./vacunas.js";
import { AREAS, FUENTE_EDI, GRUPOS, RESULTADOS, calificar, coloresArea, edadEdi, grupoPorEdad, textoEdad } from "./desarrollo.js";
import { FUENTE_SIGNOS, edadEnDias, filasSignos, fueraDeRango, presionMedia, referenciaPorEdad, textoTension } from "./signos.js";
import {
  DIAS_CORTOS,
  ESTADOS_CITA,
  METODOS_PAGO,
  TIPOS_CITA,
  archivoCalendario,
  deTexto,
  enlaceWhatsApp,
  fechaLarga,
  fechaMedia,
  hoyTexto,
  lunesDe,
  mensaje,
  pesosMx,
  sumarDias,
} from "./agenda.js";
import {
  coloresLegibles,
  contrasenaTemporal,
  crudo,
  datosDeFormulario,
  descargar,
  edadTexto,
  fecha,
  fechaHora,
  h,
  pesos,
  pintar,
  prepararPasarelas,
  reducirImagen,
  validarContrasena,
} from "./util.js";

const MINUTOS_BLOQUEO = 15;
const ROLES = { titular: "Titular", medico: "Médico", asistente: "Asistente" };
const SEXOS = { F: "Femenino", M: "Masculino" };
const ESTADOS = { activo: "Activo", gracia: "Vencido, en periodo de gracia", solo_lectura: "Solo lectura", cancelado: "Cancelado", pendiente_activacion: "Por activar" };
const ACCIONES = {
  acceso: "Entró al sistema",
  cuenta_pagada: "Pago de alta confirmado",
  pago_renovacion: "Pago de renovación confirmado",
  contrasena_cambiada: "Cambió su contraseña",
  contrasena_recuperada: "Recuperó el acceso con el código",
  contrasena_restablecida: "Restableció la contraseña de un usuario",
  marca_actualizada: "Actualizó la marca del consultorio",
  usuario_creado: "Creó un usuario",
  usuario_desactivado: "Desactivó un usuario",
  usuario_reactivado: "Reactivó un usuario",
  codigo_recuperacion_renovado: "Renovó el código de recuperación",
  paciente_creado: "Registró un paciente",
  paciente_actualizado: "Actualizó una ficha",
  expediente_abierto: "Abrió un expediente",
  consulta_creada: "Registró una nota",
  receta_creada: "Emitió una receta",
  documento_creada: "Emitió un documento médico",
  somatometria_creada: "Registró signos o medidas",
  desarrollo_creada: "Registró una prueba EDI",
  vacuna_creada: "Registró una vacuna",
  registro_anulado: "Anuló un registro",
  enlace_familia_creado: "Creó un enlace para la familia",
  enlace_familia_revocado: "Revocó un enlace para la familia",
  cita_creada: "Agendó una cita",
  cita_actualizada: "Modificó una cita",
  cita_eliminada: "Eliminó una cita",
};
const SERVICIOS = ["UCIN", "Terapia intermedia neonatal", "Cuneros", "Pediatría", "Alojamiento conjunto", "Urgencias", "Otro"];
const DIA_MS = 86400000;

const estado = {
  ruta: "",
  raiz: null,
  publica: null,
  sesion: null,
  tk: null,
  llave: null,
  pacientes: null,
  temporizador: null,
  actividad: Date.now(),
  expediente: null,
  documentoAbrir: null,
  prefill: null,
  prefillFicha: null,
  agendaDia: null,
  abrirCita: null,
  citas: new Map(),
};

/** Si una acción dejó pendiente abrir una cita, se abre cuando la vista ya está pintada. */
function abrirCitaPendiente() {
  const id = estado.abrirCita;
  estado.abrirCita = null;
  if (id && estado.citas.has(id)) detalleCita(id);
}

// ---------------------------------------------------------------------------
// Navegación
// ---------------------------------------------------------------------------

export function navegar(ruta) {
  if (esDemo()) {
    estado.ruta = ruta;
    renderizar();
    return;
  }
  if (location.hash.slice(1) === ruta) renderizar();
  else location.hash = ruta;
}

function rutaActual() {
  return esDemo() ? estado.ruta : location.hash.slice(1);
}

const llaveLista = () => !!estado.llave;

async function renderizar() {
  const ruta = rutaActual();
  const [nombre, ...resto] = ruta.split("/");
  const argumento = resto.join("/");
  window.scrollTo(0, 0);
  try {
    if (nombre === "activar") return await vistaActivar(argumento);
    if (nombre === "recuperar") return vistaRecuperar();
    if (nombre === "entrar") return vistaEntrar();
    if (!estado.sesion) {
      const hay = await cargarSesion();
      if (!hay) return vistaEntrar();
    }
    if (!llaveLista()) return vistaDesbloquear();
    if (estado.sesion.usuario.debe_cambiar) return vistaCambiarContrasena(true);
    aplicarMarca();
    switch (nombre) {
      case "pacientes":
        return await vistaPacientes();
      case "paciente":
        return await vistaPaciente(argumento);
      case "nueva-nota":
        return esMedico() ? await vistaNuevaNota(argumento) : await vistaSignos(argumento);
      case "signos":
        return await vistaSignos(argumento);
      case "documento":
        return await vistaDocumento(argumento);
      case "ficha":
        return await vistaFicha(argumento);
      case "agenda":
        return await vistaAgenda(argumento);
      case "cobros":
        return await vistaCobros();
      case "hospital":
        return await vistaHospital();
      case "nacimientos":
        return await vistaNacimientos();
      case "normatividad":
        return vistaNormatividad();
      case "cuenta-contrasena":
        return vistaCambiarContrasena(false);
      case "ajustes-marca":
        return vistaMarca();
      case "ajustes-usuarios":
        return await vistaUsuarios();
      case "ajustes-cuenta":
        return await vistaCuenta();
      case "ajustes-bitacora":
        return await vistaBitacora();
      case "ajustes-respaldo":
        return vistaRespaldo();
      default:
        return await vistaInicio();
    }
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) {
      limpiarLlave();
      estado.sesion = null;
      return vistaEntrar("Tu sesión terminó. Vuelve a entrar.");
    }
    pintar(
      estado.raiz,
      marco(h`<div class="superficie pila"><h1>No se pudo completar</h1><p class="error">${error.message}</p><p><a href="#inicio">Volver al inicio</a></p></div>`),
    );
  }
}

async function cargarSesion() {
  try {
    estado.sesion = await api("GET", "/api/sesion");
    return true;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) return false;
    throw error;
  }
}

function limpiarLlave() {
  if (estado.tk) estado.tk.fill(0);
  estado.tk = null;
  estado.llave = null;
  estado.pacientes = null;
  estado.citas = new Map();
}

function vigilarInactividad() {
  if (estado.temporizador) return;
  const marcar = () => {
    estado.actividad = Date.now();
  };
  ["click", "keydown", "pointermove", "touchstart"].forEach((e) => window.addEventListener(e, marcar, { passive: true }));
  estado.temporizador = setInterval(() => {
    if (llaveLista() && Date.now() - estado.actividad > MINUTOS_BLOQUEO * 60000) {
      limpiarLlave();
      renderizar();
    }
  }, 30000);
}

async function adoptarLlave(bytes) {
  estado.tk = bytes;
  estado.llave = await cripto.importarLlaveConsultorio(bytes);
  estado.actividad = Date.now();
  vigilarInactividad();
}

const contextoDe = (tipo, id) => cripto.contexto(estado.sesion.consultorio.id, tipo, id);
const esMedico = () => ["titular", "medico"].includes(estado.sesion.usuario.rol);
const esTitular = () => estado.sesion.usuario.rol === "titular";
const tieneModulo = (m) => estado.sesion.consultorio.modulos.includes(m);
const puedeEscribir = () => estado.sesion.consultorio.puede_escribir;
const marcaActual = () => estado.sesion.consultorio.marca ?? {};

function aplicarMarca() {
  const marca = marcaActual();
  const raiz = document.documentElement;
  if (/^#[0-9a-f]{6}$/i.test(marca.color_primario ?? "")) {
    const tema = raiz.dataset.theme;
    const oscuro = tema ? tema === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const { fuerte, sobre } = coloresLegibles(marca.color_primario, oscuro);
    const lateral = coloresLegibles(marca.color_primario, false).fuerte;
    raiz.style.setProperty("--marca", oscuro ? fuerte : marca.color_primario);
    raiz.style.setProperty("--marca-fuerte", fuerte);
    raiz.style.setProperty("--sobre-marca", sobre);
    raiz.style.setProperty("--marca-lateral", lateral);
    raiz.style.setProperty("--marca-lateral-oscuro", `color-mix(in srgb, ${lateral} 70%, #000)`);
  } else {
    ["--marca", "--marca-fuerte", "--sobre-marca", "--marca-lateral", "--marca-lateral-oscuro"].forEach((v) => raiz.style.removeProperty(v));
  }
}

// ---------------------------------------------------------------------------
// Marco común: barra lateral, barra superior y barra inferior del teléfono
// ---------------------------------------------------------------------------

function navegacion() {
  const internados = estado.pacientes ? hospitalizados(estado.pacientes).length : 0;
  return [
    { ruta: "inicio", texto: "Inicio", icono: "inicio", rutas: ["", "inicio"] },
    tieneModulo("agenda") && { ruta: "agenda", texto: "Agenda", icono: "agenda", rutas: ["agenda"] },
    { ruta: "pacientes", texto: "Pacientes", icono: "pacientes", rutas: ["pacientes", "paciente", "nueva-nota", "ficha", "documento", "signos"] },
    esMedico() && tieneModulo("hospital") && { ruta: "hospital", texto: "Hospital y UCIN", icono: "hospital", rutas: ["hospital"], cuenta: internados },
    esMedico() && tieneModulo("pediatria") && { ruta: "nacimientos", texto: "Nacimientos", icono: "bebe", rutas: ["nacimientos"] },
    tieneModulo("agenda") && { ruta: "cobros", texto: "Cobros", icono: "cobros", rutas: ["cobros"] },
    { ruta: "normatividad", texto: "Normatividad", icono: "normas", rutas: ["normatividad"] },
    esTitular() && { ruta: "ajustes-marca", texto: "Ajustes", icono: "ajustes", rutas: ["ajustes-marca", "ajustes-usuarios", "ajustes-cuenta", "ajustes-bitacora", "ajustes-respaldo"] },
  ].filter(Boolean);
}

const actual = (rutas) => rutas.includes(rutaActual().split("/")[0]);
const aria = (activo) => (activo ? crudo('aria-current="page"') : "");

function marco(contenido) {
  const { usuario, consultorio } = estado.sesion;
  const marca = marcaActual();
  const items = navegacion();
  const logo = marca.logo
    ? h`<img src="${marca.logo}" alt="Logo de ${consultorio.nombre}">`
    : h`<img src="/img/nuvora-icono.png" alt="NUVORA">`;
  const movil = ["inicio", "agenda", "pacientes", esMedico() && tieneModulo("hospital") ? "hospital" : "cobros"];
  const itemsMovil = movil.map((r) => items.find((i) => i.ruta === r)).filter(Boolean).slice(0, 4);
  return h`
    <div class="nv-app" id="nv-app">
      <aside class="nv-lateral" aria-label="Menú del consultorio">
        <div class="marca-consultorio"><div class="emblema">${logo}</div>
          <div><b>${consultorio.nombre}</b><span>${marca.especialidad || "Expediente clínico"}</span></div></div>
        <nav class="nv-nav" aria-label="Principal">
          ${items.map((i) => h`<a href="#${i.ruta}" ${aria(actual(i.rutas))}>${icono(i.icono)}<span>${i.texto}</span>${i.cuenta ? h`<span class="cuenta">${i.cuenta}</span>` : ""}</a>`)}
        </nav>
        <div class="nv-sesion">
          <span class="tenue-lateral">Sesión · ${ROLES[usuario.rol]}</span>
          <a class="quien" href="#cuenta-contrasena" title="Cambiar mi contraseña">${usuario.nombre}</a>
          <div class="fila">
            <button class="boton" type="button" data-accion="bloquear">${icono("candado")}Bloquear</button>
            <button class="boton" type="button" data-accion="salir">${icono("salir")}Salir</button>
          </div>
        </div>
      </aside>
      <button class="nv-cerrar-menu" type="button" data-accion="cerrar-menu" aria-label="Cerrar menú"></button>
      <div class="nv-cuerpo">
        <header class="nv-superior">${logo}<b>${consultorio.nombre}</b>
          <button class="boton" type="button" data-accion="abrir-menu" aria-label="Abrir menú">${icono("menu")}</button></header>
        ${avisoCuenta()}
        <main class="nv-principal" id="principal">${contenido}</main>
      </div>
      <nav class="nv-barra-movil" aria-label="Accesos rápidos">
        ${itemsMovil.map((i) => h`<a href="#${i.ruta}" ${aria(actual(i.rutas))}>${icono(i.icono)}${i.texto.split(" ")[0]}</a>`)}
        <button type="button" data-accion="abrir-menu">${icono("puntos")}Más</button>
      </nav>
      <dialog id="nv-ventana"></dialog>
    </div>`;
}

function avisoCuenta() {
  const { consultorio } = estado.sesion;
  if (consultorio.estado === "gracia") {
    return h`<div class="nv-principal" style="padding-bottom:0"><p class="aviso">Tu plan venció el ${fecha(consultorio.pagado_hasta)}. Sigues operando unos días más. ${esTitular() ? h`<a href="#ajustes-cuenta">Renovar ahora</a>` : "Avísale al titular de la cuenta."}</p></div>`;
  }
  if (!consultorio.puede_escribir) {
    return h`<div class="nv-principal" style="padding-bottom:0"><p class="aviso">Tu plan venció. Puedes consultar y exportar tus expedientes, pero no registrar información nueva. ${esTitular() ? h`<a href="#ajustes-cuenta">Renovar ahora</a>` : "Avísale al titular de la cuenta."}</p></div>`;
  }
  return "";
}

/** Encabezado de cada vista: ceja, título, bajada y acciones. */
const encabezado = (ceja, titulo, bajada = "", acciones = "") => h`
  <div class="nv-encabezado"><div class="nv-titular">${ceja ? h`<span class="ceja">${ceja}</span>` : ""}<h1>${titulo}</h1>${bajada ? h`<p class="tenue">${bajada}</p>` : ""}</div>
  ${acciones ? h`<div class="fila">${acciones}</div>` : ""}</div>`;

const vacio = (titulo, texto = "", accion = "") => h`<div class="nv-vacio"><b>${titulo}</b>${texto ? h`<span>${texto}</span>` : ""}${accion}</div>`;
const pildora = (texto, clase = "") => h`<span class="nv-pildora ${clase}">${texto}</span>`;

function iniciales(nombre) {
  return String(nombre || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}
const avatar = (p, extra = "") => h`<span class="nv-avatar ${p.datos?.sexo === "F" ? "f" : ""} ${extra}" aria-hidden="true">${iniciales(p.nombre)}</span>`;

function pantallaAcceso(titulo, contenido) {
  return h`<div class="nv-acceso">
    <div class="lado-marca">
      <div class="logo-caja"><img src="/img/nuvora-logo.png" alt="NUVORA Health" width="300" height="95"></div>
      <p>Expediente clínico electrónico. Se cifra en tu navegador antes de guardarse, y está diseñado con base en la NOM-004 y la NOM-024.</p>
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 150 C120 140 200 100 300 80 S500 40 600 20" fill="none" stroke="#58B2D5" stroke-width="3"/><path d="M0 158 C120 150 220 120 320 104 S500 74 600 60" fill="none" stroke="#2066B3" stroke-width="3" opacity=".5"/><path d="M0 145 C120 128 200 82 300 58 S500 12 600 0" fill="none" stroke="#E57C58" stroke-width="3" opacity=".6"/></svg>
    </div>
    <div class="lado-forma"><div>
      <span class="ceja">Bienvenido</span>
      <h1>${titulo}</h1>
      ${contenido}
    </div></div>
  </div>`;
}

/** Conecta un formulario con su envío: desactiva el botón, muestra errores, conserva lo escrito. */
function alEnviar(selector, trabajo) {
  const formulario = estado.raiz.querySelector(selector);
  if (!formulario) return;
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const boton = formulario.querySelector('button[type="submit"]');
    const zona = formulario.querySelector("[data-error]");
    if (zona) zona.textContent = "";
    if (boton) boton.disabled = true;
    try {
      await trabajo(datosDeFormulario(formulario), formulario);
    } catch (error) {
      if (zona) zona.textContent = error.message;
      else throw error;
    } finally {
      if (boton) boton.disabled = false;
    }
  });
}

/** Ventana (dialog) del marco. Se cierra con Esc o con el botón ×. */
function ventana(contenido, { ancho = false } = {}) {
  let d = estado.raiz.querySelector("#nv-ventana");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "nv-ventana";
    estado.raiz.appendChild(d);
  }
  d.className = ancho ? "ancho" : "";
  pintar(d, contenido);
  if (!d.open) d.showModal?.();
  d.querySelector("input:not([type=hidden]):not([readonly]), select, textarea")?.focus();
  return d;
}
const cerrarVentana = () => estado.raiz.querySelector("#nv-ventana")?.close();
const encabezadoVentana = (titulo) =>
  h`<div class="nv-ventana-encabezado"><h2>${titulo}</h2><button type="button" class="cerrar" data-accion="cerrar-ventana" aria-label="Cerrar">×</button></div>`;

function avisar(texto) {
  document.querySelector(".nv-aviso-flotante")?.remove();
  const aviso = document.createElement("div");
  aviso.className = "nv-aviso-flotante";
  aviso.setAttribute("role", "status");
  aviso.textContent = texto;
  document.body.appendChild(aviso);
  setTimeout(() => aviso.remove(), 2800);
}

/** Botón que abre WhatsApp con el mensaje listo. Sin número, no se muestra. */
function botonWhatsApp(telefono, texto, etiqueta, extra = "") {
  const url = enlaceWhatsApp(telefono, texto);
  if (!url) return "";
  return h`<a class="boton wa ${extra}" href="${url}" target="_blank" rel="noopener noreferrer">${icono("mensaje")}${etiqueta}</a>`;
}

const autorActual = () => {
  const { usuario } = estado.sesion;
  return { autor_nombre: usuario.nombre, autor_cedula: usuario.cedula ?? marcaActual().cedulas ?? null };
};

// ---------------------------------------------------------------------------
// Acceso
// ---------------------------------------------------------------------------

function vistaEntrar(aviso) {
  pintar(
    estado.raiz,
    pantallaAcceso(
      "Entrar a tu consultorio",
      h`<p class="tenue">Cada persona entra con su correo y su contraseña. Quien asiste registra agenda y medidas; las notas clínicas son solo de los médicos.</p>
      ${aviso ? h`<p class="aviso">${aviso}</p>` : ""}
      <form id="f-entrar" class="pila">
        <label class="campo">Correo<input id="entrar-correo" name="email" type="email" autocomplete="username" required></label>
        <label class="campo">Contraseña<input id="entrar-contrasena" name="contrasena" type="password" autocomplete="current-password" required></label>
        <p class="error" data-error role="alert"></p>
        <button class="boton ancho" type="submit">Entrar</button>
      </form>
      <p class="chico"><a href="#recuperar">Olvidé mi contraseña</a></p>`,
    ),
  );
  alEnviar("#f-entrar", async ({ email, contrasena }) => {
    const parametros = await api("POST", "/api/auth/parametros", { email });
    const derivadas = await cripto.derivarDeContrasena(contrasena, parametros.kdf_sal, parametros.kdf_iter);
    const sesion = await api("POST", "/api/auth/entrar", { email, auth_key: derivadas.authKey });
    estado.sesion = sesion;
    await adoptarLlave(await cripto.abrirLlave(sesion.tk_envuelta, derivadas.llaveEnvoltura));
    navegar("inicio");
  });
}

function vistaDesbloquear() {
  const { usuario, kdf_sal, kdf_iter, tk_envuelta } = estado.sesion;
  pintar(
    estado.raiz,
    pantallaAcceso(
      "Sesión bloqueada",
      h`<p class="tenue">Por privacidad, la llave de tus expedientes solo vive en la memoria de esta pestaña. Escribe tu contraseña, ${usuario.nombre}.</p>
      <form id="f-desbloquear" class="pila">
        <label class="campo">Contraseña<input id="desbloquear-contrasena" name="contrasena" type="password" autocomplete="current-password" required autofocus></label>
        <p class="error" data-error role="alert"></p>
        <button class="boton ancho" type="submit">Desbloquear</button>
      </form>
      <p class="chico"><button class="boton discreto" data-accion="salir">Entrar con otra cuenta</button></p>`,
    ),
  );
  alEnviar("#f-desbloquear", async ({ contrasena }) => {
    const derivadas = await cripto.derivarDeContrasena(contrasena, kdf_sal, kdf_iter);
    let bytes;
    try {
      bytes = await cripto.abrirLlave(tk_envuelta, derivadas.llaveEnvoltura);
    } catch {
      throw new Error("Esa contraseña no coincide.");
    }
    await adoptarLlave(bytes);
    renderizar();
  });
}

async function vistaActivar(token) {
  let info;
  try {
    info = await api("GET", `/api/activacion/${encodeURIComponent(token)}`);
  } catch (error) {
    pintar(
      estado.raiz,
      pantallaAcceso(
        "Este enlace ya no sirve",
        h`<p>${error.message}</p>
        <form id="f-reenviar" class="pila">
          <label class="campo">Tu correo<input id="reenviar-correo" name="email" type="email" required></label>
          <p class="error" data-error role="alert"></p>
          <button class="boton" type="submit">Enviarme un enlace nuevo</button>
        </form>`,
      ),
    );
    alEnviar("#f-reenviar", async ({ email }, formulario) => {
      await api("POST", "/api/activacion/reenviar", { email });
      formulario.innerHTML = "";
      formulario.append("Si esa cuenta está pendiente de activar, te enviamos un enlace nuevo.");
    });
    return;
  }

  pintar(
    estado.raiz,
    pantallaAcceso(
      "Crea tu contraseña",
      h`<p class="tenue">Pago confirmado para <strong>${info.consultorio}</strong>. Tu usuario es ${info.email}.</p>
      <p class="aviso">Tu contraseña protege tus expedientes. Ni nuestro equipo la conoce ni puede restablecerla.</p>
      <form id="f-activar" class="pila">
        <label class="campo">Contraseña de al menos 12 caracteres<input id="activar-contrasena" name="contrasena" type="password" autocomplete="new-password" required minlength="12"></label>
        <label class="campo">Repite la contraseña<input id="activar-confirmacion" name="confirmacion" type="password" autocomplete="new-password" required></label>
        <p class="error" data-error role="alert"></p>
        <button class="boton ancho" type="submit">Continuar</button>
      </form>`,
    ),
  );
  alEnviar("#f-activar", async ({ contrasena, confirmacion }) => {
    const problema = validarContrasena(contrasena, confirmacion);
    if (problema) throw new Error(problema);
    const sal = cripto.nuevaSal();
    const derivadas = await cripto.derivarDeContrasena(contrasena, sal, info.iteraciones ?? cripto.ITERACIONES);
    const tk = cripto.nuevaLlaveConsultorio();
    const codigo = cripto.nuevoCodigoRecuperacion();
    const recuperacion = await cripto.derivarDeCodigo(codigo);
    const envio = {
      kdf_sal: sal,
      kdf_iter: info.iteraciones ?? cripto.ITERACIONES,
      auth_key: derivadas.authKey,
      tk_envuelta: await cripto.envolverLlave(tk, derivadas.llaveEnvoltura),
      rec_auth: recuperacion.recAuth,
      tk_envuelta_rec: await cripto.envolverLlave(tk, recuperacion.llaveEnvoltura),
    };
    pasoCodigo(token, envio, tk, codigo, info);
  });
}

function pasoCodigo(token, envio, tk, codigo, info) {
  const ultimo = codigo.split("-").at(-1);
  pintar(
    estado.raiz,
    pantallaAcceso(
      "Guarda tu código de recuperación",
      h`<p>Si olvidas tu contraseña, este código es la única forma de recuperar tus expedientes. <strong>Nosotros no podemos recuperarlos por ti.</strong></p>
      <div class="codigo-recuperacion" id="codigo-recuperacion">${codigo}</div>
      ${esDemo() ? "" : h`<button class="boton secundario" type="button" id="b-descargar-codigo">${icono("descargar")}Descargar el código</button>`}
      <p class="tenue chico">Imprímelo o guárdalo fuera de esta computadora, en un lugar seguro.</p>
      <form id="f-confirmar-codigo" class="pila">
        <label class="campo">Para confirmar, escribe los últimos ${ultimo.length} caracteres<input id="confirmar-codigo" name="final" autocomplete="off" required></label>
        <p class="error" data-error role="alert"></p>
        <button class="boton ancho" type="submit">Ya lo guardé, entrar</button>
      </form>`,
    ),
  );
  estado.raiz.querySelector("#b-descargar-codigo")?.addEventListener("click", () => {
    descargar("codigo-recuperacion-nuvora.txt", `NUVORA: código de recuperación\nCuenta: ${info.email}\nConsultorio: ${info.consultorio}\n\n${codigo}\n\nGuárdalo en un lugar seguro. Sin este código y sin tu contraseña, nadie puede recuperar tus expedientes.\n`, "text/plain");
  });
  alEnviar("#f-confirmar-codigo", async ({ final }) => {
    if (cripto.normalizarCodigo(final) !== cripto.normalizarCodigo(ultimo)) {
      throw new Error("Esos caracteres no coinciden con el final del código.");
    }
    estado.sesion = await api("POST", `/api/activacion/${encodeURIComponent(token)}`, envio);
    await adoptarLlave(tk);
    navegar("inicio");
  });
}

function vistaRecuperar() {
  pintar(
    estado.raiz,
    pantallaAcceso(
      "Recuperar acceso",
      h`<p class="tenue">Si eres titular de la cuenta, usa tu código de recuperación. Si eres médico o asistente, pide al titular que restablezca tu contraseña.</p>
      <form id="f-recuperar" class="pila">
        <label class="campo">Correo del titular<input id="recuperar-correo" name="email" type="email" autocomplete="username" required></label>
        <label class="campo">Código de recuperación<input id="recuperar-codigo" name="codigo" autocomplete="off" required></label>
        <label class="campo">Contraseña nueva<input id="recuperar-contrasena" name="contrasena" type="password" autocomplete="new-password" required minlength="12"></label>
        <p class="error" data-error role="alert"></p>
        <button class="boton ancho" type="submit">Recuperar acceso</button>
      </form>
      <p class="chico"><a href="#entrar">Volver a entrar</a></p>`,
    ),
  );
  alEnviar("#f-recuperar", async ({ email, codigo, contrasena }) => {
    const problema = validarContrasena(contrasena);
    if (problema) throw new Error(problema);
    const rec = await cripto.derivarDeCodigo(codigo);
    const paso1 = await api("POST", "/api/auth/recuperar/paso1", { email, rec_auth: rec.recAuth });
    const tk = await cripto.abrirLlave(paso1.tk_envuelta_rec, rec.llaveEnvoltura);
    const sal = cripto.nuevaSal();
    const derivadas = await cripto.derivarDeContrasena(contrasena, sal);
    await api("POST", "/api/auth/recuperar/paso2", {
      ticket: paso1.ticket,
      kdf_sal: sal,
      kdf_iter: cripto.ITERACIONES,
      auth_key: derivadas.authKey,
      tk_envuelta: await cripto.envolverLlave(tk, derivadas.llaveEnvoltura),
    });
    vistaEntrar("Listo. Ya puedes entrar con tu contraseña nueva.");
  });
}

function vistaCambiarContrasena(obligatorio) {
  const contenido = h`
    ${obligatorio ? h`<p class="aviso">Te dieron una contraseña temporal. Crea una propia para continuar.</p>` : ""}
    <form id="f-cambiar" class="pila">
      <label class="campo">Contraseña actual<input id="cambiar-actual" name="actual" type="password" autocomplete="current-password" required></label>
      <label class="campo">Contraseña nueva, al menos 12 caracteres<input id="cambiar-nueva" name="nueva" type="password" autocomplete="new-password" required minlength="12"></label>
      <label class="campo">Repite la contraseña nueva<input id="cambiar-confirmacion" name="confirmacion" type="password" autocomplete="new-password" required></label>
      <p class="error" data-error role="alert"></p>
      <div><button class="boton" type="submit">Guardar contraseña</button></div>
    </form>`;
  pintar(
    estado.raiz,
    obligatorio
      ? pantallaAcceso("Crea tu contraseña", contenido)
      : marco(h`${encabezado("Tu cuenta", "Cambiar contraseña", `Entras como ${estado.sesion.usuario.email ?? estado.sesion.usuario.nombre}.`)}<div class="superficie pila angosto">${contenido}</div>`),
  );
  alEnviar("#f-cambiar", async ({ actual, nueva, confirmacion }) => {
    const problema = validarContrasena(nueva, confirmacion);
    if (problema) throw new Error(problema);
    const anterior = await cripto.derivarDeContrasena(actual, estado.sesion.kdf_sal, estado.sesion.kdf_iter);
    const sal = cripto.nuevaSal();
    const derivadas = await cripto.derivarDeContrasena(nueva, sal);
    const envuelta = await cripto.envolverLlave(estado.tk, derivadas.llaveEnvoltura);
    await api("POST", "/api/auth/cambiar", { auth_key_actual: anterior.authKey, kdf_sal: sal, kdf_iter: cripto.ITERACIONES, auth_key: derivadas.authKey, tk_envuelta: envuelta });
    estado.sesion.kdf_sal = sal;
    estado.sesion.kdf_iter = cripto.ITERACIONES;
    estado.sesion.tk_envuelta = envuelta;
    estado.sesion.usuario.debe_cambiar = false;
    navegar("inicio");
  });
}

// ---------------------------------------------------------------------------
// Pacientes
// ---------------------------------------------------------------------------

function nombreCompleto(d) {
  return [d.nombres, d.apellido1, d.apellido2].filter(Boolean).join(" ") || d.nombre || "Sin nombre";
}

async function abrirPaciente(fila) {
  const datos = await cripto.descifrarJson(estado.llave, fila.cifrado, contextoDe("paciente", fila.id));
  return { ...fila, datos, nombre: nombreCompleto(datos) };
}

async function cargarPacientes(forzar = false) {
  if (estado.pacientes && !forzar) return estado.pacientes;
  const lista = [];
  let siguiente = null;
  do {
    const pagina = await api("GET", `/api/pacientes${siguiente ? `?despues=${siguiente}` : ""}`);
    for (const fila of pagina.pacientes) lista.push(await abrirPaciente(fila));
    siguiente = pagina.siguiente;
  } while (siguiente);
  lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  estado.pacientes = lista;
  return lista;
}

async function pacientePorId(id) {
  const lista = await cargarPacientes();
  const paciente = lista.find((p) => p.id === id);
  if (!paciente) throw new Error("No encontramos este paciente.");
  return paciente;
}

/** Guarda la ficha cifrada (alta o cambio) y actualiza la lista en memoria. */
async function guardarPaciente(idPaciente, datos, nuevo) {
  if (!estado.publica) throw new Error("La plataforma aún no termina de configurarse. Avísale a soporte.");
  const cuerpo = {
    cifrado: await cripto.cifrarJson(estado.llave, datos, contextoDe("paciente", idPaciente)),
    nombre_sellado: await cripto.sellarNombre(estado.publica, nombreCompleto(datos)),
  };
  const r = nuevo ? await api("POST", "/api/pacientes", { id: idPaciente, ...cuerpo }) : await api("PUT", `/api/pacientes/${idPaciente}`, cuerpo);
  const abierto = await abrirPaciente(r.paciente);
  const lista = await cargarPacientes();
  const i = lista.findIndex((x) => x.id === idPaciente);
  if (i >= 0) lista[i] = abierto;
  else lista.push(abierto);
  lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return abierto;
}

const norma = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const buscarLocal = (lista, q) => {
  const consulta = norma(q.trim());
  if (!consulta) return lista;
  return lista.filter((p) => norma(`${p.nombre} ${p.datos.curp ?? ""} ${p.datos.tutor ?? ""} ${p.datos.telefono ?? ""}`).includes(consulta));
};

const isoLocal = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
const diasDeVida = (d, cuando = new Date()) => edadEnDias(d.nacimiento, cuando);
const hospitalizados = (lista) => lista.filter((p) => p.datos.hospital && !p.datos.hospital.egreso);
const recienNacidos = (lista) => lista.filter((p) => p.datos.nacimiento && diasDeVida(p.datos) >= 0 && diasDeVida(p.datos) <= 28);

/** Edad corregida (prematuros, hasta los 2 años) o edad posmenstrual si aún no llega a término. */
function edadCorregidaTexto(d, referencia = new Date()) {
  const sdg = Number(d.semanas);
  if (!d.nacimiento || !(sdg > 0 && sdg < 37)) return "";
  const dias = diasDeVida(d, referencia);
  if (!(dias >= 0) || dias >= 730) return "";
  const nacimiento = deTexto(d.nacimiento);
  const termino = new Date(nacimiento.getTime() + (40 - sdg) * 7 * DIA_MS);
  if (referencia < termino) {
    const semanas = sdg + dias / 7;
    return `${Math.floor(semanas)} semanas ${Math.round((semanas % 1) * 7)} días de edad posmenstrual`;
  }
  return `edad corregida ${edadTexto(isoLocal(termino), referencia)}`;
}

function textoEdadPaciente(d) {
  const base = edadTexto(d.nacimiento);
  const corregida = edadCorregidaTexto(d);
  return [base, corregida].filter(Boolean).join(", ");
}

function renglonPaciente(p, derecha = "") {
  const d = p.datos;
  const sub = [textoEdadPaciente(d), d.tutor, d.telefono].filter(Boolean).join(" · ");
  return h`<a class="nv-renglon" href="#paciente/${p.id}">${avatar(p)}
    <span class="cuerpo"><span class="t">${p.nombre}</span><span class="s">${sub || "Sin datos de contacto"}</span></span>
    <span class="acciones">${d.hospital && !d.hospital.egreso ? pildora(`${d.hospital.servicio}${d.hospital.cama ? ` · ${d.hospital.cama}` : ""}`, "coral") : ""}${derecha}</span></a>`;
}

function filasPacientes(lista) {
  if (!lista.length) return vacio("Ningún paciente coincide con tu búsqueda.");
  return lista.map((p) =>
    renglonPaciente(p, p.ultima_consulta_en ? pildora(`Última consulta ${fecha(p.ultima_consulta_en)}`, "gris") : pildora("Sin consultas", "gris")),
  );
}

async function vistaPacientes() {
  const lista = await cargarPacientes();
  const vacia = lista.length === 0;
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado(
        "Expedientes",
        "Pacientes",
        `${lista.length} ${lista.length === 1 ? "expediente" : "expedientes"} · un expediente por paciente (NOM-004, 5.14)`,
        puedeEscribir() ? h`<a class="boton" href="#ficha/nueva">${icono("mas")}Registrar paciente</a>` : "",
      )}
      <div class="superficie pila">
        ${vacia
          ? vacio("Todavía no tienes pacientes.", "Registra el primero para abrir su expediente.")
          : h`<label class="campo">Buscar por nombre, CURP, tutor o teléfono<input id="buscar-paciente" type="search" autocomplete="off"></label>
            <div class="nv-lista" id="cuerpo-pacientes">${filasPacientes(lista)}</div>`}
      </div>`),
  );
  const cuerpo = estado.raiz.querySelector("#cuerpo-pacientes");
  estado.raiz.querySelector("#buscar-paciente")?.addEventListener("input", (e) => pintar(cuerpo, filasPacientes(buscarLocal(lista, e.target.value))));
}

async function vistaFicha(id) {
  const nuevo = id === "nueva";
  const prefill = nuevo ? estado.prefillFicha : null;
  estado.prefillFicha = null;
  const p = nuevo ? { datos: { ...(prefill?.datos ?? {}) } } : await pacientePorId(id);
  const d = p.datos;
  const perinatal = tieneModulo("crecimiento") || tieneModulo("pediatria");
  pintar(
    estado.raiz,
    marco(h`
      ${nuevo ? "" : h`<a class="nv-volver" href="#paciente/${p.id}">← ${p.nombre}</a>`}
      ${encabezado("Ficha de identificación", nuevo ? "Registrar paciente" : `Ficha de ${p.nombre}`, "Datos generales obligatorios: nombre, sexo, edad y domicilio (NOM-004, 5.2.3).")}
      <form id="f-ficha" class="superficie pila">
        <fieldset><legend>Identificación</legend><div class="rejilla">
          <label class="campo">Nombre(s)<input id="ficha-nombres" name="nombres" required value="${d.nombres ?? ""}"></label>
          <label class="campo">Primer apellido<input id="ficha-apellido1" name="apellido1" required value="${d.apellido1 ?? ""}"></label>
          <label class="campo">Segundo apellido<input id="ficha-apellido2" name="apellido2" value="${d.apellido2 ?? ""}"></label>
          <label class="campo">CURP<input id="ficha-curp" name="curp" maxlength="18" pattern="[A-Za-z]{4}[0-9]{6}[A-Za-z]{6}[A-Za-z0-9][0-9]" value="${d.curp ?? ""}" title="18 caracteres. Déjala vacía si aún no la tiene; el sistema nunca la genera."></label>
          <label class="campo">Fecha de nacimiento<input id="ficha-nacimiento" name="nacimiento" type="date" required value="${d.nacimiento ?? ""}"></label>
          <label class="campo">Sexo<select id="ficha-sexo" name="sexo" required>
            <option value="" ${!d.sexo ? crudo("selected") : ""}>Elegir</option>
            <option value="F" ${d.sexo === "F" ? crudo("selected") : ""}>Femenino</option>
            <option value="M" ${d.sexo === "M" ? crudo("selected") : ""}>Masculino</option>
          </select></label>
          ${perinatal ? h`<label class="campo">Semanas de gestación al nacer<input id="ficha-semanas" name="semanas" type="number" min="22" max="44" step="1" value="${d.semanas ?? ""}"></label>
          <label class="campo">Peso al nacer (kg)<input id="ficha-peso-nacer" name="peso_nacer" type="number" min="0.2" max="7" step="0.001" inputmode="decimal" value="${d.peso_nacer ?? ""}"></label>
          <label class="campo">Longitud al nacer (cm)<input id="ficha-talla-nacer" name="talla_nacer" type="number" min="20" max="70" step="0.1" inputmode="decimal" value="${d.talla_nacer ?? ""}"></label>` : ""}
        </div></fieldset>
        <fieldset><legend>Contacto</legend><div class="rejilla">
          <label class="campo">Madre, padre o responsable<input id="ficha-tutor" name="tutor" value="${d.tutor ?? ""}"></label>
          <label class="campo">Teléfono o WhatsApp<input id="ficha-telefono" name="telefono" type="tel" value="${d.telefono ?? ""}"></label>
          <label class="campo">Correo<input id="ficha-correo" name="correo" type="email" value="${d.correo ?? ""}"></label>
        </div></fieldset>
        <fieldset><legend>Datos generales</legend><div class="rejilla">
          <label class="campo">Grupo sanguíneo y Rh<input id="ficha-grupo" name="grupo_sanguineo" value="${d.grupo_sanguineo ?? ""}" placeholder="O+"></label>
          <label class="campo">Ocupación o escolaridad<input id="ficha-ocupacion" name="ocupacion" value="${d.ocupacion ?? ""}"></label>
          <label class="campo">Domicilio<input id="ficha-domicilio" name="domicilio" value="${d.domicilio ?? ""}"></label>
        </div></fieldset>
        <fieldset><legend>Historia clínica</legend><div class="pila">
          <label class="campo">Alergias<textarea id="ficha-alergias" name="alergias">${d.alergias ?? ""}</textarea></label>
          <label class="campo">Antecedentes heredofamiliares<textarea id="ficha-heredofamiliares" name="heredofamiliares">${d.heredofamiliares ?? ""}</textarea></label>
          <label class="campo">Antecedentes personales patológicos (enfermedades, cirugías, hospitalizaciones, transfusiones)<textarea id="ficha-patologicos" name="patologicos">${d.patologicos ?? ""}</textarea></label>
          <label class="campo">Antecedentes personales no patológicos (alimentación, actividad física, tabaco, alcohol, vivienda)<textarea id="ficha-no-patologicos" name="no_patologicos">${d.no_patologicos ?? ""}</textarea></label>
          ${d.sexo === "M" ? "" : h`<label class="campo">Antecedentes gineco-obstétricos<textarea id="ficha-gineco" name="gineco_obstetricos">${d.gineco_obstetricos ?? ""}</textarea></label>`}
          <label class="campo">Antecedentes perinatales y desarrollo<textarea id="ficha-perinatales" name="perinatales">${d.perinatales ?? ""}</textarea></label>
          <label class="campo">Inmunizaciones<textarea id="ficha-inmunizaciones" name="inmunizaciones">${d.inmunizaciones ?? ""}</textarea></label>
          <label class="campo">Medicamentos que toma actualmente<textarea id="ficha-medicamentos" name="medicamentos_actuales">${d.medicamentos_actuales ?? ""}</textarea></label>
          <label class="campo">Otros antecedentes de importancia<textarea id="ficha-antecedentes" name="antecedentes">${d.antecedentes ?? ""}</textarea></label>
        </div></fieldset>
        <p class="error" data-error role="alert"></p>
        <div class="fila"><button class="boton" type="submit">Guardar ficha</button><a class="boton secundario" href="#${nuevo ? "pacientes" : `paciente/${p.id}`}">Cancelar</a></div>
      </form>`),
  );
  alEnviar("#f-ficha", async (valores) => {
    const datos = { ...d, ...valores, curp: valores.curp?.toUpperCase() || "" };
    const idPaciente = nuevo ? cripto.nuevoId() : p.id;
    await guardarPaciente(idPaciente, datos, nuevo);
    const pendiente = prefill?.cita;
    if (nuevo && pendiente) {
      pendiente.datos.paciente_id = idPaciente;
      pendiente.datos.nombre = nombreCompleto(datos);
      await guardarCita(pendiente, false).catch(() => {});
    }
    navegar(`paciente/${idPaciente}`);
  });
}

// ---------------------------------------------------------------------------
// Inicio
// ---------------------------------------------------------------------------

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
}

async function vistaInicio() {
  const lista = await cargarPacientes();
  const hoy = hoyTexto();
  const agenda = tieneModulo("agenda");
  const citas = agenda ? await cargarCitas(hoy, sumarDias(hoy, 1)) : [];
  const deHoy = citas.filter((c) => c.dia === hoy && c.datos.estado !== "cancelada").sort((a, b) => (a.datos.hora ?? "").localeCompare(b.datos.hora ?? ""));
  const porConfirmar = citas.filter((c) => c.datos.estado === "pendiente").length;
  const internados = esMedico() && tieneModulo("hospital") ? hospitalizados(lista) : [];
  const nacidos = esMedico() && tieneModulo("pediatria") ? recienNacidos(lista) : [];
  const ahora = new Date();
  const esteMes = (v) => {
    if (!v) return false;
    const f = new Date(v);
    return f.getFullYear() === ahora.getFullYear() && f.getMonth() === ahora.getMonth();
  };
  const atendidosMes = lista.filter((p) => esteMes(p.ultima_consulta_en)).length;
  const recientes = [...lista]
    .sort((a, b) => new Date(b.ultima_consulta_en ?? b.actualizado_en ?? b.creado_en ?? 0) - new Date(a.ultima_consulta_en ?? a.actualizado_en ?? a.creado_en ?? 0))
    .slice(0, 6);
  const { usuario } = estado.sesion;

  const cifra = (n, etiqueta, destino, clase = "") => h`<a class="superficie nv-cifra ${clase}" href="#${destino}"><span class="n">${n}</span><span class="l">${etiqueta}</span></a>`;
  const filaCita = (c) => {
    const e = ESTADOS_CITA[c.datos.estado] ?? ESTADOS_CITA.pendiente;
    return h`<a class="nv-renglon" href="#agenda/${c.dia}"><span class="nv-avatar cuadro" aria-hidden="true">${c.datos.hora ?? ""}</span>
      <span class="cuerpo"><span class="t">${c.datos.nombre || "Paciente"}</span><span class="s">${c.datos.tipo ?? ""}</span></span>
      <span class="acciones">${pildora(e.texto, e.clase)}</span></a>`;
  };

  pintar(
    estado.raiz,
    marco(h`
      ${encabezado(
        fechaLarga(hoy),
        `${saludo()}, ${usuario.nombre}`,
        "Esto es lo que tienes pendiente hoy.",
        h`${agenda && puedeEscribir() ? h`<button class="boton" type="button" data-accion="nueva-cita" data-dia="${hoy}">${icono("agenda")}Agendar cita</button>` : ""}
        ${puedeEscribir() ? h`<a class="boton secundario" href="#ficha/nueva">${icono("pacientes")}Registrar paciente</a>` : ""}`,
      )}
      <div class="nv-rejilla g4">
        ${agenda ? cifra(deHoy.length, "Citas hoy", `agenda/${hoy}`) : ""}
        ${agenda ? cifra(porConfirmar, "Por confirmar", `agenda/${hoy}`, "alerta") : ""}
        ${cifra(lista.length, lista.length === 1 ? "Paciente" : "Pacientes", "pacientes")}
        ${internados.length || (esMedico() && tieneModulo("hospital")) ? cifra(internados.length, "Internados", "hospital", "coral") : cifra(atendidosMes, "Atendidos este mes", "pacientes", "coral")}
      </div>
      ${lista.length === 0
        ? h`<div class="superficie">${vacio("Todavía no tienes pacientes.", "Registra el primero para abrir su expediente.", puedeEscribir() ? h`<a class="boton" href="#ficha/nueva" style="margin-top:10px">${icono("mas")}Registrar paciente</a>` : "")}</div>`
        : ""}
      <div class="nv-rejilla g2">
        ${agenda
          ? h`<section class="superficie pila"><div class="fila-entre"><h3>Citas de hoy</h3><a class="chico" href="#agenda/${hoy}">Ver agenda</a></div>
              <div class="nv-lista">${deHoy.length ? deHoy.map(filaCita) : vacio("Sin citas para hoy", "Agenda una cita y envíale la confirmación por WhatsApp.")}</div></section>`
          : ""}
        <div class="nv-columna">
          ${lista.length
            ? h`<section class="superficie pila"><div class="fila-entre"><h3>Pacientes recientes</h3><a class="chico" href="#pacientes">Ver todos</a></div>
                <div class="nv-lista">${recientes.map((p) => renglonPaciente(p, p.ultima_consulta_en ? h`<span class="chico tenue">${fecha(p.ultima_consulta_en)}</span>` : ""))}</div></section>`
            : ""}
          ${internados.length
            ? h`<section class="superficie pila"><div class="fila-entre"><h3>Hospital y UCIN</h3><a class="chico" href="#hospital">Ver todos</a></div>
                <div class="nv-lista">${internados.map((p) => renglonPaciente(p, pildora(`Día ${diaEstancia(p.datos.hospital)}`, "gris")))}</div></section>`
            : ""}
          ${nacidos.length
            ? h`<section class="superficie pila"><div class="fila-entre"><h3>Recién nacidos</h3><a class="chico" href="#nacimientos">Nacimientos</a></div>
                <div class="nv-lista">${nacidos.map((p) => renglonPaciente(p))}</div></section>`
            : ""}
        </div>
      </div>`),
  );
  abrirCitaPendiente();
}

// ---------------------------------------------------------------------------
// Expediente del paciente
// ---------------------------------------------------------------------------

async function cargarRegistros(pacienteId) {
  const { registros } = await api("GET", `/api/pacientes/${pacienteId}/registros`);
  const abiertos = [];
  for (const r of registros) {
    try {
      abiertos.push({ ...r, datos: await cripto.descifrarJson(estado.llave, r.cifrado, contextoDe(r.tipo, r.id)) });
    } catch {
      abiertos.push({ ...r, datos: null, ilegible: true });
    }
  }
  return abiertos;
}

async function guardarRegistros(pacienteId, lista) {
  const envio = [];
  for (const { tipo, contenido } of lista) {
    const id = cripto.nuevoId();
    envio.push({ id, tipo, cifrado: await cripto.cifrarJson(estado.llave, contenido, contextoDe(tipo, id)) });
  }
  await api("POST", `/api/pacientes/${pacienteId}/registros`, { registros: envio });
  return envio.map((r) => r.id);
}

function bloqueDatos(pares) {
  const visibles = pares.filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (!visibles.length) return "";
  return h`<dl>${visibles.map(([k, v]) => h`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`;
}

function textoSignos(s) {
  if (!s) return "";
  const partes = [
    s.peso && `Peso ${s.peso} kg`,
    s.talla && `Talla ${s.talla} cm`,
    s.pc && `PC ${s.pc} cm`,
    s.temperatura && `Temp ${s.temperatura} °C`,
    s.fc && `FC ${s.fc} lpm`,
    s.fr && `FR ${s.fr} rpm`,
    s.sat && `SatO₂ ${s.sat}%`,
    (s.pas || s.ta) && `TA ${textoTension(s)} mmHg`,
    s.glucosa && `Glucosa ${s.glucosa} mg/dl`,
  ].filter(Boolean);
  return partes.join(" · ");
}

function tarjetaNota(nota, recetas) {
  if (nota.ilegible) return h`<article class="nota"><p class="error">Este registro no se pudo abrir: su contenido no corresponde a este expediente.</p></article>`;
  const d = nota.datos;
  const receta = recetas.find((r) => r.datos?.consulta_id === nota.id);
  return h`<article class="nota ${nota.anulado_en ? "anulada" : ""}">
    <div class="fila-entre">
      <h3>${fechaHora(nota.creado_en)} ${nota.anulado_en ? h`<span class="insignia alerta">Anulada</span>` : ""}</h3>
      <div class="fila">
        ${receta ? h`<button class="boton secundario chico" data-accion="ver-receta" data-id="${receta.id}">${icono("receta")}Ver receta</button>` : ""}
        ${receta && tieneModulo("familia") && esMedico() && puedeEscribir() ? h`<button class="boton secundario chico" data-accion="enlace-familia" data-id="${receta.id}">${icono("enlace")}Enviar a la familia</button>` : ""}
        ${!nota.anulado_en && esMedico() && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${nota.id}">Anular</button>` : ""}
      </div>
    </div>
    ${bloqueDatos([
      ["Motivo de consulta", d.motivo],
      ["Evolución", d.evolucion],
      ["Signos y medidas", textoSignos(d.signos)],
      ["Exploración física", d.exploracion],
      ["Diagnósticos CIE-10", d.cie10?.length ? textoCie(d.cie10) : ""],
      ["Diagnósticos", d.diagnosticos],
      ["Plan e indicaciones", d.plan],
      ["Próxima cita", d.proxima_cita ? fecha(`${d.proxima_cita}T12:00:00`) : ""],
    ])}
    ${d.cie10?.length && !nota.anulado_en ? panelGuias(d.cie10) : ""}
    <p class="tenue chico">${d.autor_nombre ?? ""}${d.autor_cedula ? `, cédula ${d.autor_cedula}` : ""}</p>
  </article>`;
}

function diagnosticoDe(nota) {
  if (!nota?.datos) return "";
  return [nota.datos.cie10?.length ? textoCie(nota.datos.cie10) : "", nota.datos.diagnosticos].filter(Boolean).join("; ");
}

const diaEstancia = (hospital) => Math.max(1, Math.floor((Date.now() - deTexto(hospital.ingreso).getTime()) / DIA_MS) + 1);

/** Resumen de una fila del expediente para la línea de tiempo. */
function hitoExpediente(r, idPaciente) {
  const destino = { consulta: "notas", receta: "recetas", documento: "documentos", somatometria: "signos", desarrollo: "desarrollo", vacuna: "vacunas" }[r.tipo] ?? "resumen";
  const d = r.datos;
  let titulo = "Registro";
  let detalle = "";
  if (r.ilegible || !d) {
    titulo = "Registro ilegible";
  } else if (r.tipo === "consulta") {
    titulo = "Nota de evolución";
    detalle = [d.motivo, diagnosticoDe(r)].filter(Boolean).join(" · ");
  } else if (r.tipo === "receta") {
    titulo = "Receta";
    detalle = (d.medicamentos ?? []).map((m) => m.nombre).join(", ");
  } else if (r.tipo === "documento") {
    titulo = tituloDocumento(d);
  } else if (r.tipo === "somatometria") {
    titulo = "Signos y medidas";
    detalle = textoSignos(d);
  } else if (r.tipo === "desarrollo") {
    titulo = `Prueba EDI: ${d.resultado?.texto ?? ""}`;
    detalle = d.grupo ? `Grupo ${d.grupo}` : "";
  } else if (r.tipo === "vacuna") {
    titulo = `Vacuna: ${d.nombre ?? d.vacuna}${d.dosis ? `, dosis ${d.dosis}` : ""}`;
    detalle = [d.fecha && fecha(`${d.fecha}T12:00:00`), d.lote && `lote ${d.lote}`].filter(Boolean).join(" · ");
  }
  return h`<a class="nv-hito ${r.tipo} ${r.anulado_en ? "anulado" : ""}" href="#paciente/${idPaciente}/${destino}">
    <span class="fila"><b>${titulo}</b>${r.anulado_en ? pildora("Anulado", "mal") : ""}<span class="chico tenue">${fechaHora(r.creado_en)}</span></span>
    ${detalle ? h`<span class="chico tenue">${detalle}</span>` : ""}
  </a>`;
}

async function vistaPaciente(argumento) {
  const [id, pedida] = argumento.split("/");
  const paciente = await pacientePorId(id);
  const registros = await cargarRegistros(id);
  const d = paciente.datos;
  const medico = esMedico();
  const de = (tipo) => registros.filter((r) => r.tipo === tipo);
  const notas = de("consulta");
  const recetas = de("receta");
  const somatometrias = de("somatometria").filter((r) => r.datos);
  const documentos = de("documento");
  const desarrollos = de("desarrollo");
  const vacunas = de("vacuna");
  const pestanas = [
    ["resumen", "Resumen"],
    ...(medico ? [["expediente", "Expediente"], ["notas", "Notas"], ["recetas", "Recetas"], ["documentos", "Documentos"]] : []),
    ...(tieneModulo("crecimiento") ? [["crecimiento", "Curvas"]] : []),
    ["somatometria", "Somatometría"],
    ["signos", "Signos vitales"],
    ...(medico && tieneModulo("pediatria") ? [["desarrollo", "Desarrollo (EDI)"]] : []),
    ...(tieneModulo("pediatria") ? [["vacunas", "Vacunas"]] : []),
    ["ficha", "Ficha"],
  ];
  const pestana = pestanas.some(([k]) => k === pedida) ? pedida : "resumen";
  estado.expediente = { paciente, registros, recetas, documentos, desarrollos, vacunas };

  let cuerpo = "";
  if (pestana === "resumen") cuerpo = await pestanaResumen(paciente, { notas, somatometrias, vacunas, desarrollos });
  else if (pestana === "expediente") {
    const orden = [...registros].sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en));
    cuerpo = h`<section class="superficie pila"><div class="fila-entre"><h3>Expediente clínico</h3><span class="chico tenue">Conservación mínima: 5 años desde el último acto médico (NOM-004, 5.4)</span></div>
      ${orden.length ? h`<div class="nv-linea-tiempo">${orden.map((r) => hitoExpediente(r, id))}</div>` : vacio("El expediente está vacío.", "Las notas, recetas, documentos, signos, pruebas y vacunas aparecerán aquí en orden.")}</section>`;
  } else if (pestana === "notas") {
    cuerpo = h`<section class="superficie pila">${notas.length ? notas.map((n) => tarjetaNota(n, recetas)) : vacio("Aún no hay notas.", "Registra la primera consulta.")}</section>`;
  } else if (pestana === "recetas") {
    cuerpo = h`<section class="superficie pila">${recetas.length
      ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>Medicamentos</th><th></th></tr></thead><tbody>
          ${recetas.map((r) => h`<tr class="${r.anulado_en ? "anulada" : ""}"><td>${fechaHora(r.creado_en)}</td><td>${(r.datos?.medicamentos ?? []).map((m) => m.nombre).join(", ")}</td><td><div class="fila">${r.datos ? h`<button class="boton secundario chico" data-accion="ver-receta" data-id="${r.id}">Ver receta</button>` : ""}${r.datos && tieneModulo("familia") && puedeEscribir() ? h`<button class="boton secundario chico" data-accion="enlace-familia" data-id="${r.id}">Enviar a la familia</button>` : ""}</div></td></tr>`)}
        </tbody></table></div>`
      : vacio("Aún no hay recetas.", "La receta se escribe dentro de la nota de evolución y se imprime con tu diseño.")}</section>`;
  } else if (pestana === "documentos") {
    cuerpo = pestanaDocumentos(id, documentos);
  } else if (pestana === "crecimiento") {
    cuerpo = h`<section class="superficie pila" id="zona-curva">
      <div class="fila-entre"><h3>Curvas de crecimiento OMS</h3>${puedeEscribir() ? h`<a class="boton chico" href="#signos/${id}">${icono("mas")}Registrar medidas</a>` : ""}</div>
      <div class="rejilla">
        <label class="campo">Indicador<select id="curva-indicador">${OPCIONES_INDICADOR.map((o) => h`<option value="${o.id}">${o.nombre}</option>`)}</select></label>
        ${d.semanas && Number(d.semanas) < 37 ? h`<label class="campo">Edad<select id="curva-edad"><option value="corregida">Corregida (${d.semanas} semanas al nacer)</option><option value="cronologica">Cronológica</option></select></label>` : ""}
      </div>
      <div id="curva-resultado" class="pila"><p class="tenue">Calculando…</p></div>
    </section>`;
  } else if (pestana === "somatometria") {
    cuerpo = pestanaSomatometria(paciente, somatometrias);
  } else if (pestana === "signos") {
    cuerpo = pestanaSignos(paciente, notas, somatometrias);
  } else if (pestana === "desarrollo") {
    cuerpo = pestanaDesarrollo(paciente, desarrollos);
  } else if (pestana === "vacunas") {
    cuerpo = pestanaVacunas(paciente, vacunas);
  } else {
    cuerpo = h`<section class="superficie pila">${bloqueDatos([
      ["Nombre", paciente.nombre],
      ["CURP", d.curp || "Sin registrar"],
      ["Fecha de nacimiento", d.nacimiento ? fecha(`${d.nacimiento}T12:00:00`) : ""],
      ["Sexo", SEXOS[d.sexo]],
      ["Semanas de gestación", d.semanas],
      ["Peso al nacer", d.peso_nacer ? `${d.peso_nacer} kg` : ""],
      ["Longitud al nacer", d.talla_nacer ? `${d.talla_nacer} cm` : ""],
      ["Responsable", d.tutor],
      ["Teléfono", d.telefono],
      ["Correo", d.correo],
      ["Domicilio", d.domicilio],
      ["Ocupación o escolaridad", d.ocupacion],
      ["Grupo sanguíneo", d.grupo_sanguineo],
      ["Alergias", d.alergias],
      ["Heredofamiliares", d.heredofamiliares],
      ["Personales patológicos", d.patologicos],
      ["Personales no patológicos", d.no_patologicos],
      ["Gineco-obstétricos", d.gineco_obstetricos],
      ["Perinatales y desarrollo", d.perinatales],
      ["Inmunizaciones", d.inmunizaciones],
      ["Medicamentos actuales", d.medicamentos_actuales],
      ["Otros antecedentes", d.antecedentes],
    ])}${puedeEscribir() ? h`<div><a class="boton secundario" href="#ficha/${id}">${icono("ficha")}Editar ficha</a></div>` : ""}</section>`;
  }

  const internado = d.hospital && !d.hospital.egreso ? d.hospital : null;
  pintar(
    estado.raiz,
    marco(h`
      <a class="nv-volver" href="#pacientes">← Pacientes</a>
      <div class="nv-encabezado">
        <div class="nv-cabeza-paciente">${avatar(paciente, "grande")}
          <div><h1>${paciente.nombre}</h1>
            <p class="tenue">${[textoEdadPaciente(d), SEXOS[d.sexo], d.curp].filter(Boolean).join(" · ")}</p>
            ${internado ? h`<div class="fila">${pildora(`${internado.servicio}${internado.cama ? ` · cama ${internado.cama}` : ""} · día ${diaEstancia(internado)}`, "coral")}</div>` : ""}
          </div></div>
        <div class="fila">
          ${puedeEscribir() && medico ? h`<a class="boton" href="#nueva-nota/${id}">${icono("nota")}Nota de evolución</a>` : ""}
          ${puedeEscribir() ? h`<a class="boton secundario" href="#signos/${id}">${icono("pulso")}Signos y medidas</a>` : ""}
          ${medico && !esDemo() ? h`<button class="boton fantasma" data-accion="exportar-paciente" data-id="${id}">${icono("descargar")}Exportar</button>` : ""}
        </div>
      </div>
      ${d.alergias ? h`<p class="aviso"><strong>Alergias:</strong> ${d.alergias}</p>` : ""}
      <nav class="pestanas" aria-label="Expediente">${pestanas.map(([clave, texto]) => h`<a href="#paciente/${id}/${clave}" ${aria(clave === pestana)}>${texto}</a>`)}</nav>
      <div class="pila" id="zona-paciente">${cuerpo}</div>
      <div id="zona-hoja"></div>
      <dialog id="dialogo-familia"></dialog>
    `),
  );

  if (pestana === "crecimiento") {
    const medidas = medidasDesdeRegistros(somatometrias);
    const redibujar = async () => {
      const zona = estado.raiz.querySelector("#curva-resultado");
      if (!d.nacimiento || !d.sexo) return pintar(zona, h`<p class="aviso">Completa la fecha de nacimiento y el sexo en la ficha para ver la curva.</p>`);
      pintar(
        zona,
        await dibujarCurva({
          indicador: estado.raiz.querySelector("#curva-indicador").value,
          sexo: d.sexo,
          nacimiento: d.nacimiento,
          semanas: d.semanas ? Number(d.semanas) : null,
          corregir: estado.raiz.querySelector("#curva-edad")?.value === "corregida",
          medidas,
        }),
      );
    };
    estado.raiz.querySelector("#curva-indicador").addEventListener("change", redibujar);
    estado.raiz.querySelector("#curva-edad")?.addEventListener("change", redibujar);
    await redibujar();
  }
  if (pestana === "desarrollo") conectarFormularioEdi(paciente);
  if (estado.documentoAbrir) {
    const abrir = estado.documentoAbrir;
    estado.documentoAbrir = null;
    mostrarDocumento(abrir);
  }
}

async function pestanaResumen(paciente, { notas, somatometrias, vacunas, desarrollos }) {
  const d = paciente.datos;
  const medico = esMedico();
  const vigentes = notas.filter((n) => n.datos && !n.anulado_en);
  const ultima = vigentes[0];
  const medidas = medidasDesdeRegistros(somatometrias);
  const puntajes = tieneModulo("crecimiento") ? await ultimosPuntajes({ sexo: d.sexo, nacimiento: d.nacimiento, semanas: d.semanas, medidas }).catch(() => ({})) : {};
  const caja = (id, etiqueta, unidad) => {
    const p = puntajes[id];
    const sin = medidas.filter((m) => Number.isFinite(m[id === "wfa" ? "peso" : id === "lhfa" ? "talla" : "pc"])).at(-1);
    if (!p && !sin) return h`<div><span class="chico tenue">${etiqueta}</span><span class="n">—</span></div>`;
    const valor = p?.valor ?? sin?.[id === "wfa" ? "peso" : id === "lhfa" ? "talla" : "pc"];
    return h`<div><span class="chico tenue">${etiqueta}</span><span class="n">${Number(valor).toFixed(id === "wfa" ? 2 : 1)} <small>${unidad}</small></span>
      ${p && Number.isFinite(p.percentil) ? h`<span class="chico tenue">Percentil ${p.percentil.toFixed(0)} · z ${p.z >= 0 ? "+" : ""}${p.z.toFixed(2)}${p.corregida ? " · edad corregida" : ""}</span>` : ""}</div>`;
  };
  const cart = d.nacimiento && tieneModulo("pediatria") ? cartilla(d.nacimiento, vacunas) : null;
  const ultimaEdi = desarrollos.find((r) => r.datos && !r.anulado_en);
  const telefono = d.telefono;
  return h`<div class="nv-rejilla g2">
    <section class="superficie pila"><h3>Datos generales</h3>
      <table class="nv-tabla-datos"><tbody>
        <tr><td>Responsable</td><td><strong>${d.tutor || "—"}</strong></td></tr>
        <tr><td>Teléfono</td><td><div class="fila">${telefono || "—"} ${botonWhatsApp(telefono, `Hola${d.tutor ? ` ${d.tutor}` : ""}, le escribe ${estado.sesion.consultorio.nombre}.`, "Escribir", "chico")}</div></td></tr>
        <tr><td>Correo</td><td>${d.correo || "—"}</td></tr>
        <tr><td>Domicilio</td><td>${d.domicilio || "—"}</td></tr>
        <tr><td>Grupo y Rh</td><td>${d.grupo_sanguineo || "—"}</td></tr>
        ${d.semanas || d.peso_nacer ? h`<tr><td>Al nacer</td><td>${[d.semanas && `${d.semanas} semanas`, d.peso_nacer && `${d.peso_nacer} kg`, d.talla_nacer && `${d.talla_nacer} cm`].filter(Boolean).join(" · ")}</td></tr>` : ""}
        ${medico ? h`<tr><td>Último diagnóstico</td><td>${diagnosticoDe(ultima) || "—"}</td></tr>` : ""}
        ${medico && ultima?.datos.proxima_cita ? h`<tr><td>Próxima cita indicada</td><td>${fecha(`${ultima.datos.proxima_cita}T12:00:00`)}</td></tr>` : ""}
      </tbody></table>
    </section>
    <div class="nv-columna">
      <section class="superficie pila">
        <div class="fila-entre"><h3>${tieneModulo("crecimiento") ? "Crecimiento (OMS)" : "Última somatometría"}</h3>
          ${tieneModulo("crecimiento") ? h`<a class="boton secundario chico" href="#paciente/${paciente.id}/crecimiento">${icono("grafica")}Ver curvas</a>` : ""}</div>
        <div class="nv-zcaja">${caja("wfa", "Peso", "kg")}${caja("lhfa", "Longitud o talla", "cm")}${caja("hcfa", "Perímetro cefálico", "cm")}</div>
        ${(() => {
          const ultimaMedida = medidas.filter((x) => [x.peso, x.talla, x.pc].some(Number.isFinite)).at(-1);
          return ultimaMedida ? h`<p class="chico tenue">Última medida: ${fecha(ultimaMedida.fecha)}</p>` : "";
        })()}
      </section>
      ${medico
        ? h`<section class="superficie pila"><div class="fila-entre"><h3>Notas recientes</h3><a class="chico" href="#paciente/${paciente.id}/notas">Ver notas</a></div>
            ${vigentes.length
              ? h`<div class="nv-lista">${vigentes.slice(0, 3).map((n) => h`<a class="nv-renglon" href="#paciente/${paciente.id}/notas"><span class="nv-avatar cuadro" aria-hidden="true">${icono("nota")}</span>
                  <span class="cuerpo"><span class="t">${n.datos.motivo || "Nota de evolución"}</span><span class="s">${fechaHora(n.creado_en)}${diagnosticoDe(n) ? ` · ${diagnosticoDe(n)}` : ""}</span></span></a>`)}</div>`
              : vacio("Aún no hay notas.", "Registra la primera consulta.")}</section>`
        : h`<section class="superficie pila"><h3>Notas clínicas</h3><p class="tenue">Las notas clínicas solo las consultan médicos. Puedes registrar signos y medidas${tieneModulo("pediatria") ? ", vacunas" : ""} y actualizar la ficha.</p></section>`}
      ${cart
        ? h`<section class="superficie pila"><div class="fila-entre"><h3>Vacunas</h3><a class="chico" href="#paciente/${paciente.id}/vacunas">Ver cartilla</a></div>
            ${cart.pendientes.length
              ? h`<p>${pildora(`${cart.pendientes.length} ${cart.pendientes.length === 1 ? "dosis pendiente" : "dosis pendientes"}`, "coral")}</p><p class="chico tenue">${cart.pendientes.slice(0, 4).map(nombreDosis).join(" · ")}</p>`
              : h`<p>${pildora("Sin dosis atrasadas ni por aplicar hoy", "ok")}</p>`}</section>`
        : ""}
      ${medico && ultimaEdi
        ? h`<section class="superficie pila"><div class="fila-entre"><h3>Desarrollo (EDI)</h3><a class="chico" href="#paciente/${paciente.id}/desarrollo">Ver pruebas</a></div>
            <p><span class="nv-punto ${ultimaEdi.datos.resultado?.color}"></span><strong>${ultimaEdi.datos.resultado?.texto}</strong> <span class="chico tenue">· ${fecha(`${ultimaEdi.datos.fecha}T12:00:00`)} · grupo ${ultimaEdi.datos.grupo}</span></p></section>`
        : ""}
    </div>
  </div>`;
}

function pestanaDocumentos(id, documentos) {
  const disponibles = Object.entries(PLANTILLAS).filter(([, p]) => !p.modulo || tieneModulo(p.modulo));
  return h`<section class="superficie pila">
    ${puedeEscribir()
      ? h`<h3>Emitir un documento</h3>
        ${GRUPOS_DOCUMENTO.map((grupo) => {
          const del = disponibles.filter(([, p]) => (p.grupo ?? "Otros documentos") === grupo);
          if (!del.length) return "";
          return h`<div class="nv-grupo-doc"><span class="ceja">${grupo}</span><div class="tarjetas-documento">${del.map(
            ([clave, p]) => h`<a class="tarjeta-documento" href="#documento/${id}/${clave}"><strong>${p.nombre}</strong><span class="tenue chico">${p.descripcion}</span></a>`,
          )}</div></div>`;
        })}`
      : ""}
    <h3>Documentos emitidos</h3>
    ${documentos.length
      ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>Documento</th><th></th></tr></thead><tbody>
          ${documentos.map((r) => h`<tr class="${r.anulado_en ? "anulada" : ""}"><td>${fechaHora(r.creado_en)}</td><td>${r.datos ? tituloDocumento(r.datos) : "No se pudo abrir"} ${r.anulado_en ? h`<span class="insignia alerta">Anulado</span>` : ""}</td>
            <td><div class="fila">${r.datos ? h`<button class="boton secundario chico" data-accion="ver-documento" data-id="${r.id}">Ver e imprimir</button>` : ""}
            ${r.datos && tieneModulo("familia") && puedeEscribir() ? h`<button class="boton secundario chico" data-accion="enlace-familia" data-id="${r.id}">Enviar a la familia</button>` : ""}
            ${!r.anulado_en && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${r.id}">Anular</button>` : ""}</div></td></tr>`)}
        </tbody></table></div>`
      : vacio("Aún no hay documentos.")}
  </section>`;
}

// ---------------------------------------------------------------------------
// Somatometría y signos vitales
// ---------------------------------------------------------------------------

function pestanaSomatometria(paciente, somatometrias) {
  const d = paciente.datos;
  const filas = somatometrias
    .filter((r) => !r.anulado_en && (r.datos.peso || r.datos.talla || r.datos.pc))
    .map((r) => ({ ...r, cuando: r.datos.fecha || r.creado_en }))
    .sort((a, b) => new Date(b.cuando) - new Date(a.cuando));
  const imc = (r) => {
    const p = parseFloat(r.datos.peso);
    const t = parseFloat(r.datos.talla);
    return p > 0 && t > 0 ? (p / (t / 100) ** 2).toFixed(1) : "";
  };
  return h`<section class="superficie pila">
    <div class="fila-entre"><h3>Somatometría</h3>${puedeEscribir() ? h`<a class="boton chico" href="#signos/${paciente.id}">${icono("mas")}Registrar medidas</a>` : ""}</div>
    ${filas.length
      ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>Edad</th><th>Peso (kg)</th><th>Longitud o talla (cm)</th><th>PC (cm)</th><th>IMC</th><th></th></tr></thead><tbody>
          ${filas.map((r) => h`<tr><td>${fechaHora(r.cuando)}</td><td>${edadTexto(d.nacimiento, new Date(r.cuando))}</td><td>${r.datos.peso ?? ""}</td><td>${r.datos.talla ?? ""}</td><td>${r.datos.pc ?? ""}</td><td>${imc(r)}</td>
            <td>${esMedico() && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${r.id}">Anular</button>` : ""}</td></tr>`)}
        </tbody></table></div>`
      : vacio("Aún no hay medidas.", "Las medidas de cada nota y las que registre el consultorio aparecen aquí.")}
    <p class="chico tenue">Las medidas de las notas de evolución también se guardan aquí y alimentan las curvas de crecimiento.</p>
  </section>`;
}

function celdaSigno(valor, rango, unidad) {
  if (valor === undefined || valor === null || valor === "") return h`<td></td>`;
  const fuera = fueraDeRango(valor, rango);
  if (!fuera) return h`<td>${valor}</td>`;
  return h`<td><span class="nv-fuera" title="${fuera === "alto" ? "Por arriba" : "Por debajo"} del rango de referencia (${rango[0]} a ${rango[1]} ${unidad})">${valor} ${fuera === "alto" ? "↑" : "↓"}</span></td>`;
}

function pestanaSignos(paciente, notas, somatometrias) {
  const d = paciente.datos;
  const filas = filasSignos(esMedico() ? notas : [], somatometrias);
  const hoy = referenciaPorEdad(diasDeVida(d));
  return h`<section class="superficie pila">
    <div class="fila-entre"><h3>Signos vitales</h3>${puedeEscribir() ? h`<a class="boton chico" href="#signos/${paciente.id}">${icono("mas")}Registrar signos</a>` : ""}</div>
    ${hoy ? h`<p class="chico">Referencia para ${hoy.grupo.toLowerCase()}: frecuencia cardiaca en vigilia ${hoy.fc[0]} a ${hoy.fc[1]} lpm, frecuencia respiratoria ${hoy.fr[0]} a ${hoy.fr[1]} rpm.</p>` : ""}
    ${filas.length
      ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>FC</th><th>FR</th><th>Temp</th><th>SatO₂</th><th>TA (PAM)</th><th>Glucosa</th><th>Peso</th><th>Origen</th></tr></thead><tbody>
          ${filas.map((f) => {
            const ref = referenciaPorEdad(edadEnDias(d.nacimiento, f.fecha));
            return h`<tr><td>${fechaHora(f.fecha)}</td>${celdaSigno(f.fc, ref?.fc, "lpm")}${celdaSigno(f.fr, ref?.fr, "rpm")}<td>${f.temperatura ?? ""}</td><td>${f.sat ? `${f.sat}%` : ""}</td><td>${textoTension(f)}</td><td>${f.glucosa ?? ""}</td><td>${f.peso ?? ""}</td><td>${f.origen === "nota" ? pildora("Nota", "gris") : pildora("Registro", "")}</td></tr>`;
          })}
        </tbody></table></div>`
      : vacio("Aún no hay signos vitales.", "Regístralos aquí o en la nota de evolución.")}
    <p class="chico tenue">${FUENTE_SIGNOS} Es una referencia para interpretar: la fiebre, el llanto o el sueño cambian estos valores, y el criterio clínico es tuyo.</p>
  </section>`;
}

async function vistaSignos(id) {
  const paciente = await pacientePorId(id);
  const d = paciente.datos;
  const ref = referenciaPorEdad(diasDeVida(d));
  const ahora = new Date();
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const campo = (nombre, etiqueta, extra = "") =>
    h`<label class="campo">${etiqueta}<input id="signos-${nombre}" name="${nombre}" type="number" inputmode="decimal" ${crudo(extra)}></label>`;
  pintar(
    estado.raiz,
    marco(h`
      <a class="nv-volver" href="#paciente/${id}">← ${paciente.nombre}</a>
      ${encabezado("Signos y medidas", paciente.nombre, [textoEdadPaciente(d), ref ? `Referencia PALS para ${ref.grupo.toLowerCase()}: FC ${ref.fc[0]}–${ref.fc[1]}, FR ${ref.fr[0]}–${ref.fr[1]}` : ""].filter(Boolean).join(" · "))}
      ${d.alergias ? h`<p class="aviso"><strong>Alergias:</strong> ${d.alergias}</p>` : ""}
      <form id="f-signos" class="superficie pila">
        <label class="campo" style="max-width:280px">Fecha y hora<input id="signos-fecha" name="fecha" type="datetime-local" required value="${local}"></label>
        <fieldset><legend>Somatometría</legend><div class="rejilla">
          ${campo("peso", "Peso (kg)", 'step="0.001" min="0.2" max="250"')}
          ${campo("talla", "Longitud o talla (cm)", 'step="0.1" min="20" max="230"')}
          ${campo("pc", "Perímetro cefálico (cm)", 'step="0.1" min="15" max="70"')}
        </div></fieldset>
        <fieldset><legend>Signos vitales</legend><div class="rejilla">
          ${campo("temperatura", "Temperatura (°C)", 'step="0.1" min="30" max="44"')}
          ${campo("fc", "Frecuencia cardiaca (lpm)", 'step="1" min="20" max="300"')}
          ${campo("fr", "Frecuencia respiratoria (rpm)", 'step="1" min="5" max="150"')}
          ${campo("sat", "Saturación de O₂ (%)", 'step="1" min="40" max="100"')}
          ${campo("pas", "Tensión arterial sistólica", 'step="1" min="20" max="260"')}
          ${campo("pad", "Tensión arterial diastólica", 'step="1" min="10" max="200"')}
          <label class="campo">Presión arterial media<input id="signos-pam" readonly tabindex="-1" placeholder="Se calcula sola"></label>
          ${campo("glucosa", "Glucosa capilar (mg/dl)", 'step="1" min="10" max="900"')}
        </div></fieldset>
        <label class="campo">Notas<input id="signos-notas" name="notas" maxlength="300" placeholder="Por ejemplo: tomado en reposo, con llanto, en incubadora"></label>
        <p class="error" data-error role="alert"></p>
        <div class="fila"><button class="boton" type="submit">Guardar</button><a class="boton secundario" href="#paciente/${id}/signos">Cancelar</a></div>
      </form>`),
  );
  const formulario = estado.raiz.querySelector("#f-signos");
  const pam = formulario.querySelector("#signos-pam");
  formulario.addEventListener("input", () => {
    const valor = presionMedia(formulario.pas.value, formulario.pad.value);
    pam.value = valor ? `${valor} mmHg` : "";
  });
  alEnviar("#f-signos", async (valores) => {
    const contenido = { fecha: new Date(valores.fecha).toISOString(), ...autorActual() };
    for (const clave of ["peso", "talla", "pc", "temperatura", "fc", "fr", "sat", "pas", "pad", "glucosa"]) if (valores[clave]) contenido[clave] = valores[clave];
    if (contenido.pas && contenido.pad) {
      contenido.pam = presionMedia(contenido.pas, contenido.pad);
      contenido.ta = `${contenido.pas}/${contenido.pad}`;
    }
    if (valores.notas) contenido.notas = valores.notas;
    const algo = ["peso", "talla", "pc", "temperatura", "fc", "fr", "sat", "pas", "pad", "glucosa"].some((c) => contenido[c]);
    if (!algo) throw new Error("Escribe al menos una medida o un signo para guardar.");
    await guardarRegistros(id, [{ tipo: "somatometria", contenido }]);
    const soloMedidas = !["temperatura", "fc", "fr", "sat", "pas", "pad", "glucosa"].some((c) => contenido[c]);
    navegar(`paciente/${id}/${soloMedidas ? "somatometria" : "signos"}`);
  });
}

// ---------------------------------------------------------------------------
// Desarrollo: prueba EDI
// ---------------------------------------------------------------------------

function chips(nombre, colores, actual) {
  const textos = { verde: "Verde", amarillo: "Amarillo", rojo: "Rojo" };
  return h`<div class="nv-semaforo" role="radiogroup">${colores.map(
    (c) => h`<label class="${c}"><input type="radio" name="${nombre}" value="${c}" ${c === actual ? crudo("checked") : ""}><span class="nv-punto ${c}"></span>${textos[c]}</label>`,
  )}</div>`;
}

function pestanaDesarrollo(paciente, desarrollos) {
  const d = paciente.datos;
  if (!d.nacimiento) return h`<section class="superficie"><p class="aviso">Completa la fecha de nacimiento en la ficha para aplicar la prueba EDI.</p></section>`;
  const historial = desarrollos.filter((r) => r.datos);
  return h`
    ${puedeEscribir()
      ? h`<form id="f-edi" class="superficie pila">
          <div class="fila-entre"><h3>Nueva prueba EDI</h3><span class="chico tenue">Aplica la prueba con el formato oficial y registra aquí el color de cada eje.</span></div>
          <div class="rejilla">
            <label class="campo">Fecha de evaluación<input id="edi-fecha" name="fecha" type="date" required value="${hoyTexto()}"></label>
            <label class="campo">Grupo de edad<select id="edi-grupo" name="grupo">${GRUPOS.map((g) => h`<option value="${g.n}">Grupo ${g.n}: ${g.texto}</option>`)}</select></label>
          </div>
          <div id="edi-edad" class="chico"></div>
          <div class="nv-seccion">Áreas del desarrollo</div>
          <div id="edi-areas"></div>
          <div class="nv-seccion">Exploración, alarma, alerta y riesgo</div>
          <div class="nv-area-edi"><strong>Exploración neurológica</strong>${chips("neuro", ["verde", "rojo"], "verde")}</div>
          <div class="nv-area-edi" id="edi-fila-alarma"><strong>Señales de alarma</strong>${chips("alarma", ["verde", "rojo"], "verde")}</div>
          <div class="rejilla">
            <label class="campo">Señales de alerta presentes<input id="edi-alertas" name="alertas" type="number" min="0" max="10" value="0"></label>
            <label class="campo">Factores de riesgo biológico presentes<input id="edi-frb" name="frb" type="number" min="0" max="15" value="0"></label>
          </div>
          <div id="edi-resultado"></div>
          <div class="rejilla">
            <label class="campo">Resultado que se registra<select id="edi-final" name="final">${Object.entries(RESULTADOS).map(([c, t]) => h`<option value="${c}">${t}</option>`)}</select></label>
          </div>
          <label class="campo">Observaciones<textarea id="edi-observaciones" name="observaciones"></textarea></label>
          <label class="campo">Plan y seguimiento<textarea id="edi-plan" name="plan" placeholder="Orientación a la familia, estimulación, nueva evaluación o envío según tu criterio"></textarea></label>
          <p class="error" data-error role="alert"></p>
          <div><button class="boton" type="submit">Guardar prueba</button></div>
          <p class="chico tenue">${FUENTE_EDI} NUVORA no incluye los reactivos del manual.</p>
        </form>`
      : ""}
    <section class="superficie pila"><h3>Pruebas registradas</h3>
      ${historial.length
        ? h`<div class="nv-lista">${historial.map((r) => {
            const e = r.datos;
            return h`<div class="nv-renglon ${r.anulado_en ? "anulada" : ""}"><span class="nv-avatar cuadro" aria-hidden="true">${icono("desarrollo")}</span>
              <span class="cuerpo"><span class="t"><span class="nv-punto ${e.resultado?.color}"></span>${e.resultado?.texto ?? ""}${r.anulado_en ? " (anulada)" : ""}</span>
              <span class="s">${fecha(`${e.fecha}T12:00:00`)} · grupo ${e.grupo} · edad ${e.corregida ? "corregida" : "cronológica"} ${textoEdad(e.corregida ? e.dias_corregida : e.dias_cronologica)}</span>
              <span class="s">${AREAS.map(([k, n]) => `${n}: ${e.areas?.[k] ?? "—"}`).join(" · ")}</span></span>
              <span class="acciones"><button class="boton secundario chico" data-accion="imprimir-edi" data-id="${r.id}">${icono("imprimir")}Imprimir</button>
              ${!r.anulado_en && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${r.id}">Anular</button>` : ""}</span></div>`;
          })}</div>`
        : vacio("Aún no hay pruebas EDI.", "Se aplica de 1 mes a 5 años 11 meses; en prematuros menores de 2 años con edad corregida.")}
    </section>`;
}

function conectarFormularioEdi(paciente) {
  const formulario = estado.raiz.querySelector("#f-edi");
  if (!formulario) return;
  const d = paciente.datos;
  const zonaEdad = formulario.querySelector("#edi-edad");
  const zonaAreas = formulario.querySelector("#edi-areas");
  const selectGrupo = formulario.querySelector("#edi-grupo");
  const zonaResultado = formulario.querySelector("#edi-resultado");
  const selectFinal = formulario.querySelector("#edi-final");
  let finalTocado = false;
  let grupoTocado = false;
  let edad = null;

  const pintarAreas = (grupo) => {
    const previos = Object.fromEntries(AREAS.map(([k]) => [k, formulario.querySelector(`input[name="area_${k}"]:checked`)?.value]));
    const colores = coloresArea(grupo);
    pintar(zonaAreas, AREAS.map(([k, n]) => h`<div class="nv-area-edi"><strong>${n}</strong>${chips(`area_${k}`, colores, colores.includes(previos[k]) ? previos[k] : "verde")}</div>`));
    formulario.querySelector("#edi-fila-alarma").hidden = grupo <= 1;
  };
  const leer = () => {
    const grupo = Number(selectGrupo.value);
    const valor = (n) => formulario.querySelector(`input[name="${n}"]:checked`)?.value;
    return {
      grupo,
      areas: Object.fromEntries(AREAS.map(([k]) => [k, valor(`area_${k}`) ?? "verde"])),
      neuro: valor("neuro") ?? "verde",
      alarma: grupo <= 1 ? "verde" : valor("alarma") ?? "verde",
      alertas: Number(formulario.alertas.value) || 0,
      frb: Number(formulario.frb.value) || 0,
    };
  };
  const calcularEdad = () => {
    edad = edadEdi(d.nacimiento, d.semanas, formulario.fecha.value || hoyTexto());
    const usada = edad.corrige ? edad.corregida : edad.cronologica;
    const grupo = grupoPorEdad(usada);
    pintar(
      zonaEdad,
      h`<div class="nv-zcaja"><div><span class="chico tenue">Edad cronológica</span><span class="n">${textoEdad(edad.cronologica)}</span></div>
        ${edad.corrige ? h`<div><span class="chico tenue">Edad corregida: (40 − ${d.semanas}) × 7 = ${edad.resta} días</span><span class="n">${textoEdad(edad.corregida)}</span></div>` : ""}
        <div><span class="chico tenue">Grupo</span><span class="n">${grupo ? grupo.n : "—"}</span>${grupo ? "" : h`<span class="chico nv-fuera">Fuera del rango de aplicación</span>`}</div></div>`,
    );
    if (grupo && !grupoTocado) selectGrupo.value = String(grupo.n);
  };
  const recalcular = () => {
    const e = leer();
    const r = calificar(e);
    if (!finalTocado) selectFinal.value = r.color;
    pintar(
      zonaResultado,
      h`<div class="nv-resultado ${r.color}"><b>${r.texto}</b><span class="chico">Calificación según el bloque ${r.bloque} del manual:</span>
        <ul class="chico" style="margin:0;padding-left:18px">${r.razones.map((x) => h`<li>${x}</li>`)}</ul>
        ${selectFinal.value !== r.color ? h`<span class="chico"><strong>Registrarás otro resultado:</strong> ${RESULTADOS[selectFinal.value]}.</span>` : ""}</div>`,
    );
  };
  calcularEdad();
  pintarAreas(Number(selectGrupo.value));
  recalcular();
  formulario.fecha.addEventListener("change", () => {
    calcularEdad();
    pintarAreas(Number(selectGrupo.value));
    recalcular();
  });
  selectGrupo.addEventListener("change", () => {
    grupoTocado = true;
    pintarAreas(Number(selectGrupo.value));
    recalcular();
  });
  selectFinal.addEventListener("change", () => {
    finalTocado = true;
    recalcular();
  });
  formulario.addEventListener("change", (e) => {
    if (e.target !== selectFinal && e.target !== selectGrupo && e.target !== formulario.fecha) recalcular();
  });
  formulario.addEventListener("input", (e) => {
    if (e.target.type === "number") recalcular();
  });
  alEnviar("#f-edi", async (valores) => {
    const e = leer();
    if (!grupoPorEdad(edad.corrige ? edad.corregida : edad.cronologica)) {
      throw new Error("La edad está fuera del rango de aplicación de la prueba EDI.");
    }
    const sugerido = calificar(e);
    const contenido = {
      prueba: "EDI",
      fecha: valores.fecha,
      grupo: e.grupo,
      dias_cronologica: edad.cronologica,
      dias_corregida: edad.corregida,
      corregida: edad.corrige,
      areas: e.areas,
      neuro: e.neuro,
      alarma: e.alarma,
      alertas: e.alertas,
      frb: e.frb,
      resultado_sugerido: { color: sugerido.color, texto: sugerido.texto, razones: sugerido.razones },
      resultado: { color: valores.final, texto: RESULTADOS[valores.final] },
      observaciones: valores.observaciones,
      plan: valores.plan,
      ...autorActual(),
    };
    await guardarRegistros(paciente.id, [{ tipo: "desarrollo", contenido }]);
    avisar("Prueba EDI guardada");
    renderizar();
  });
}

function mostrarEdi(id) {
  const { paciente, desarrollos } = estado.expediente;
  const r = desarrollos.find((x) => x.id === id);
  if (!r?.datos) return;
  const e = r.datos;
  const contenido = h`
    <p><strong>Prueba:</strong> Evaluación del Desarrollo Infantil (EDI) · <strong>Fecha:</strong> ${fecha(`${e.fecha}T12:00:00`)} · <strong>Grupo:</strong> ${e.grupo}</p>
    <p><strong>Edad cronológica:</strong> ${textoEdad(e.dias_cronologica)}${e.corregida ? h` · <strong>Edad corregida:</strong> ${textoEdad(e.dias_corregida)}` : ""}</p>
    <div class="hoja-bloque"><strong>Áreas del desarrollo</strong><ul>${AREAS.map(([k, n]) => h`<li>${n}: ${e.areas?.[k] ?? "—"}</li>`)}</ul></div>
    <p><strong>Exploración neurológica:</strong> ${e.neuro} · <strong>Señales de alarma:</strong> ${e.alarma} · <strong>Señales de alerta:</strong> ${e.alertas} · <strong>Factores de riesgo biológico:</strong> ${e.frb}</p>
    <p><strong>Resultado:</strong> ${e.resultado?.texto} (${e.resultado?.color})</p>
    ${e.observaciones ? h`<div class="hoja-bloque"><strong>Observaciones</strong><p>${e.observaciones}</p></div>` : ""}
    ${e.plan ? h`<div class="hoja-bloque"><strong>Plan</strong><p>${e.plan}</p></div>` : ""}`;
  mostrarHoja(`Prueba EDI: ${e.resultado?.texto ?? ""}`, hojaDocumento({
    marca: marcaActual(),
    consultorio: estado.sesion.consultorio.nombre,
    paciente: datosPacienteHoja(paciente, r.creado_en),
    documento: { titulo: "Evaluación del Desarrollo Infantil (EDI)", autor_nombre: e.autor_nombre, autor_cedula: e.autor_cedula },
    creado: r.creado_en,
    contenido,
  }));
}

// ---------------------------------------------------------------------------
// Vacunas
// ---------------------------------------------------------------------------

function pestanaVacunas(paciente, vacunas) {
  const d = paciente.datos;
  if (!d.nacimiento) return h`<section class="superficie"><p class="aviso">Completa la fecha de nacimiento en la ficha para ver la cartilla.</p></section>`;
  const c = cartilla(d.nacimiento, vacunas);
  const textoRecordatorio = `Hola${d.tutor ? ` ${d.tutor}` : ""}, le saluda ${estado.sesion.consultorio.nombre}. A ${d.nombres ?? paciente.nombre} le ${c.pendientes.length === 1 ? "toca" : "tocan"}: ${c.pendientes.map((f) => `${nombreDosis(f)} (programada el ${fecha(`${f.programada}T12:00:00`)})`).join("; ")}. ¿Le agendamos su cita?`;
  return h`<section class="superficie pila">
    <div class="fila-entre"><h3>Cartilla de vacunación</h3>
      <div class="fila">
        ${c.pendientes.length && d.telefono ? botonWhatsApp(d.telefono, textoRecordatorio, "Recordatorio", "chico") : ""}
        ${puedeEscribir() ? h`<button class="boton secundario chico" data-accion="otra-vacuna">${icono("mas")}Otra vacuna</button>` : ""}
        <button class="boton fantasma chico" data-accion="imprimir-cartilla">${icono("imprimir")}Imprimir cartilla</button>
      </div></div>
    ${c.pendientes.length
      ? h`<p class="aviso"><strong>${c.pendientes.length} ${c.pendientes.length === 1 ? "dosis pendiente" : "dosis pendientes"}:</strong> ${c.pendientes.map((f) => `${nombreDosis(f)} (${f.estado.texto.toLowerCase()})`).join(", ")}.</p>`
      : h`<p>${pildora("Sin dosis atrasadas ni por aplicar hoy", "ok")}</p>`}
    <div class="desborde"><table><thead><tr><th>Vacuna</th><th>Edad</th><th>Programada</th><th>Estado</th><th>Aplicada</th><th></th></tr></thead><tbody>
      ${c.filas.map((f) => h`<tr>
        <td><strong>${f.vacuna.nombre}</strong>${f.vacuna.dosis.length > 1 ? h`<br><span class="chico tenue">Dosis ${f.dosis.n}</span>` : ""}</td>
        <td>${f.dosis.edad}</td><td>${fecha(`${f.programada}T12:00:00`)}</td>
        <td><span class="nv-vacuna-estado ${f.estado.clave}">${f.estado.texto}</span></td>
        <td>${f.aplicada ? h`${fecha(`${f.aplicada.datos.fecha}T12:00:00`)}${f.aplicada.datos.lote ? h`<br><span class="chico tenue">Lote ${f.aplicada.datos.lote}</span>` : ""}` : ""}</td>
        <td>${!f.aplicada && puedeEscribir() && f.estado.clave !== "fuera" ? h`<button class="boton secundario chico" data-accion="registrar-vacuna" data-vacuna="${f.vacuna.id}" data-dosis="${f.dosis.n}">Registrar</button>` : ""}
          ${f.aplicada && esMedico() && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${f.aplicada.id}">Anular</button>` : ""}</td>
      </tr>`)}
    </tbody></table></div>
    ${c.otras.length
      ? h`<h3>Otras vacunas aplicadas</h3><div class="desborde"><table><thead><tr><th>Vacuna</th><th>Fecha</th><th>Lote</th><th></th></tr></thead><tbody>
          ${c.otras.map((r) => h`<tr><td>${r.datos.nombre}${r.datos.dosis ? `, dosis ${r.datos.dosis}` : ""}</td><td>${fecha(`${r.datos.fecha}T12:00:00`)}</td><td>${r.datos.lote ?? ""}</td><td>${esMedico() && puedeEscribir() ? h`<button class="boton discreto chico" data-accion="anular" data-id="${r.id}">Anular</button>` : ""}</td></tr>`)}
        </tbody></table></div>`
      : ""}
    <p class="chico tenue">${ESQUEMA.filter((v) => v.nota).map((v) => `${v.nombre}: ${v.nota}`).join(" ")} Esquema: ${FUENTE_ESQUEMA} <a href="${URL_ESQUEMA}" target="_blank" rel="noopener noreferrer">Ver el PRONAM</a>.</p>
  </section>`;
}

function dialogoVacuna(vacunaId, dosis) {
  const { paciente } = estado.expediente;
  const vacuna = ESQUEMA.find((v) => v.id === vacunaId);
  const otra = !vacuna;
  ventana(h`${encabezadoVentana(otra ? "Registrar otra vacuna" : `${vacuna.nombre}${vacuna.dosis.length > 1 ? `, dosis ${dosis}` : ""}`)}
    <form id="f-vacuna" class="pila">
      <div class="rejilla">
        ${otra ? h`<label class="campo">Vacuna<input id="vacuna-nombre" name="nombre" required list="vacunas-comunes"></label>
          <datalist id="vacunas-comunes">${["Influenza (temporada)", "COVID-19 (refuerzo anual)", "Meningococo", "Varicela, segunda dosis", "Hepatitis A, segunda dosis", "VPH", "Td", "Otra"].map((v) => h`<option value="${v}">`)}</datalist>
          <label class="campo">Dosis<input id="vacuna-dosis" name="dosis" type="number" min="1" max="10" value="1"></label>` : ""}
        <label class="campo">Fecha de aplicación<input id="vacuna-fecha" name="fecha" type="date" required value="${hoyTexto()}" max="${hoyTexto()}"></label>
        <label class="campo">Lote<input id="vacuna-lote" name="lote" maxlength="60"></label>
        <label class="campo">Sitio y vía<input id="vacuna-sitio" name="sitio" maxlength="80" placeholder="Muslo izquierdo, intramuscular"></label>
      </div>
      <label class="campo">Notas<input id="vacuna-notas" name="notas" maxlength="200"></label>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton" type="submit">Guardar</button><button class="boton secundario" type="button" data-accion="cerrar-ventana">Cancelar</button></div>
    </form>`);
  alEnviar("#f-vacuna", async (valores) => {
    const contenido = otra
      ? { vacuna: "otra", nombre: valores.nombre, dosis: Number(valores.dosis) || 1, fecha: valores.fecha, lote: valores.lote, sitio: valores.sitio, notas: valores.notas, ...autorActual() }
      : { vacuna: vacuna.id, nombre: vacuna.nombre, dosis: Number(dosis), fecha: valores.fecha, lote: valores.lote, sitio: valores.sitio, notas: valores.notas, ...autorActual() };
    await guardarRegistros(paciente.id, [{ tipo: "vacuna", contenido }]);
    cerrarVentana();
    avisar("Vacuna registrada");
    renderizar();
  });
}

function imprimirCartilla() {
  const { paciente, vacunas } = estado.expediente;
  const d = paciente.datos;
  if (!d.nacimiento) return;
  const c = cartilla(d.nacimiento, vacunas);
  const contenido = h`
    <p><strong>Fecha de nacimiento:</strong> ${fecha(`${d.nacimiento}T12:00:00`)}${d.curp ? h` · <strong>CURP:</strong> ${d.curp}` : ""}</p>
    <table class="rx"><thead><tr><th>Vacuna</th><th>Edad</th><th>Programada</th><th>Aplicada</th><th>Lote</th></tr></thead><tbody>
      ${c.filas.map((f) => h`<tr><td>${nombreDosis(f)}</td><td>${f.dosis.edad}</td><td>${fecha(`${f.programada}T12:00:00`)}</td><td>${f.aplicada ? fecha(`${f.aplicada.datos.fecha}T12:00:00`) : f.estado.texto}</td><td>${f.aplicada?.datos.lote ?? ""}</td></tr>`)}
      ${c.otras.map((r) => h`<tr><td>${r.datos.nombre}${r.datos.dosis ? `, dosis ${r.datos.dosis}` : ""}</td><td></td><td></td><td>${fecha(`${r.datos.fecha}T12:00:00`)}</td><td>${r.datos.lote ?? ""}</td></tr>`)}
    </tbody></table>
    <p class="chico">Esquema de referencia: ${FUENTE_ESQUEMA}</p>`;
  mostrarHoja("Cartilla de vacunación", hojaDocumento({
    marca: marcaActual(),
    consultorio: estado.sesion.consultorio.nombre,
    paciente: datosPacienteHoja(paciente, new Date().toISOString()),
    documento: { titulo: "Cartilla de vacunación", ...autorActual() },
    creado: new Date().toISOString(),
    contenido,
  }));
}

// ---------------------------------------------------------------------------
// Receta, documentos y enlace para la familia
// ---------------------------------------------------------------------------

const datosPacienteHoja = (paciente, creado) => ({
  nombre: paciente.nombre,
  edad: edadTexto(paciente.datos.nacimiento, new Date(creado)),
  alergias: paciente.datos.alergias,
  curp: paciente.datos.curp,
});

function mostrarHoja(titulo, hoja, aviso = "") {
  const zona = estado.raiz.querySelector("#zona-hoja");
  if (!zona) return;
  pintar(
    zona,
    h`<section class="superficie pila">
      <div class="fila-entre"><h2>${titulo}</h2>
        <div class="fila">${esDemo() ? "" : h`<button class="boton" data-accion="imprimir">${icono("imprimir")}Imprimir o guardar en PDF</button>`}
        <button class="boton discreto" data-accion="cerrar-hoja">Cerrar</button></div>
      </div>
      ${aviso}
      ${hoja}
    </section>`,
  );
  zona.scrollIntoView({ behavior: "smooth", block: "start" });
}

function mostrarReceta(id) {
  const { paciente, recetas } = estado.expediente;
  const receta = recetas.find((r) => r.id === id);
  if (!receta?.datos) return;
  mostrarHoja(
    "Receta",
    hojaReceta({
      marca: marcaActual(),
      consultorio: estado.sesion.consultorio.nombre,
      paciente: { nombre: paciente.nombre, edad: edadTexto(paciente.datos.nacimiento, new Date(receta.creado_en)), alergias: paciente.datos.alergias },
      receta: receta.datos,
      creado: receta.creado_en,
    }),
  );
}

function vistaHojaDocumento(registro, paciente) {
  const pacienteHoja = datosPacienteHoja(paciente, registro.creado_en);
  return hojaDocumento({
    marca: marcaActual(),
    consultorio: estado.sesion.consultorio.nombre,
    paciente: pacienteHoja,
    documento: { ...registro.datos, titulo: tituloDocumento(registro.datos) },
    creado: registro.creado_en,
    contenido: contenidoDocumento(registro.datos, { paciente: pacienteHoja, creado: registro.creado_en }),
  });
}

function mostrarDocumento(id) {
  const { paciente, documentos } = estado.expediente;
  const documento = documentos.find((r) => r.id === id);
  if (!documento?.datos) return;
  mostrarHoja(
    tituloDocumento(documento.datos),
    vistaHojaDocumento(documento, paciente),
    documento.anulado_en ? h`<p class="aviso">Este documento fue anulado el ${fechaHora(documento.anulado_en)}.</p>` : "",
  );
}

async function dialogoFamilia(idRegistro) {
  const { paciente, recetas, documentos } = estado.expediente;
  const receta = recetas.find((r) => r.id === idRegistro);
  const documento = documentos?.find((r) => r.id === idRegistro);
  const registro = receta ?? documento;
  const dialogo = estado.raiz.querySelector("#dialogo-familia");
  pintar(
    dialogo,
    h`<form id="f-familia" class="pila" method="dialog">
      <h2>Enviar a la familia</h2>
      <p class="tenue">Creamos un enlace con ${receta ? "esta receta" : "este documento"}. Se abre con una llave que solo viaja en el propio enlace.</p>
      <label class="campo">Disponible durante<select id="familia-dias" name="dias"><option value="7">7 días</option><option value="15">15 días</option><option value="30">30 días</option></select></label>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton" type="submit">Crear enlace</button><button class="boton secundario" type="button" data-accion="cerrar-dialogo">Cancelar</button></div>
    </form>`,
  );
  if (dialogo.showModal) dialogo.showModal();
  dialogo.querySelector("#f-familia").addEventListener("submit", async (e) => {
    e.preventDefault();
    const zona = dialogo.querySelector("[data-error]");
    try {
      const dias = Number(new FormData(e.target).get("dias"));
      const contenido = {
        tipo: receta ? "receta" : "documento",
        consultorio: estado.sesion.consultorio.nombre,
        marca: marcaActual(),
        paciente: datosPacienteHoja(paciente, registro.creado_en),
        ...(receta ? { receta: receta.datos } : { documento: registro.datos }),
        creado: registro.creado_en,
      };
      // Si las imágenes de la marca pesan demasiado para el enlace, se omiten primero la marca de agua y el segundo logo.
      for (const campo of ["logo2", "firma", "logo"]) {
        if (JSON.stringify(contenido).length < 950_000) break;
        contenido.marca = { ...contenido.marca, [campo]: null };
      }
      const { cifrado, llaveEnlace } = await cripto.cifrarParaEnlace(contenido);
      const id = cripto.nuevoId();
      await api("POST", "/api/familia", { id, paciente_id: paciente.id, cifrado, dias });
      if (esDemo()) {
        pintar(
          dialogo,
          h`<div class="pila">
            <h2>Enlace cifrado creado</h2>
            <p>${receta ? "La receta" : "El documento"} ya se cifró con una llave que solo viaja en el enlace, y vencería en ${dias} días. En esta demostración el enlace no se envía.</p>
            <div><button class="boton" type="button" data-accion="cerrar-dialogo">Cerrar</button></div>
          </div>`,
        );
        return;
      }
      const url = `${location.origin}/familia.html#${id}.${llaveEnlace}`;
      const texto = `Hola. Aquí está ${receta ? "la receta" : tituloDocumento(registro.datos).toLowerCase()} de ${paciente.datos.nombres ?? paciente.nombre}: ${url}`;
      pintar(
        dialogo,
        h`<div class="pila">
          <h2>Enlace listo</h2>
          <label class="campo">Enlace, vence en ${dias} días<input id="familia-enlace" readonly value="${url}"></label>
          <div class="fila">
            <a class="boton wa" href="${enlaceWhatsApp(paciente.datos.telefono, texto) || `https://wa.me/?text=${encodeURIComponent(texto)}`}" target="_blank" rel="noopener noreferrer">${icono("mensaje")}Abrir en WhatsApp</a>
            <button class="boton secundario" type="button" data-accion="copiar-enlace">Copiar</button>
            <button class="boton discreto" type="button" data-accion="cerrar-dialogo">Cerrar</button>
          </div>
        </div>`,
      );
    } catch (error) {
      zona.textContent = error.message;
    }
  });
}

// ---------------------------------------------------------------------------
// Nueva nota
// ---------------------------------------------------------------------------

function filaMedicamento(i) {
  return h`<div class="medicamento" data-medicamento>
    <label class="campo">Medicamento <span class="tenue chico" data-grupo></span><input id="med-nombre-${i}" name="med_nombre" list="catalogo-medicamentos" autocomplete="off" placeholder="Escribe para buscar en el catálogo"></label>
    <label class="campo">Presentación<input id="med-presentacion-${i}" name="med_presentacion" autocomplete="off"></label>
    <label class="campo">Dosis<input id="med-dosis-${i}" name="med_dosis"></label>
    <label class="campo">Vía<input id="med-via-${i}" name="med_via" list="lista-vias" autocomplete="off"></label>
    <label class="campo">Frecuencia<input id="med-frecuencia-${i}" name="med_frecuencia" list="lista-frecuencias" autocomplete="off"></label>
    <label class="campo">Duración<input id="med-duracion-${i}" name="med_duracion" list="lista-duraciones" autocomplete="off"></label>
    <label class="campo" style="grid-column:1/-1">Indicaciones de este medicamento<input id="med-indicaciones-${i}" name="med_indicaciones"></label>
    ${i > 0 ? h`<div style="grid-column:1/-1"><button class="boton discreto" type="button" data-quitar-medicamento>Quitar este medicamento</button></div>` : ""}
  </div>`;
}

async function vistaNuevaNota(id) {
  const paciente = await pacientePorId(id);
  const d = paciente.datos;
  const ref = referenciaPorEdad(diasDeVida(d));
  let contador = 1;
  pintar(
    estado.raiz,
    marco(h`
      <a class="nv-volver" href="#paciente/${id}">← ${paciente.nombre}</a>
      ${encabezado("Consulta · NOM-004, 6.2", "Nota de evolución", `${paciente.nombre} · ${textoEdadPaciente(d)}`)}
      ${d.alergias ? h`<p class="aviso"><strong>Alergias:</strong> ${d.alergias}</p>` : ""}
      <form id="f-nota" class="superficie pila">
        <label class="campo">Motivo de consulta<input id="nota-motivo" name="motivo" required></label>
        <label class="campo">Evolución y actualización del cuadro clínico<textarea id="nota-evolucion" name="evolucion"></textarea></label>
        <fieldset><legend>Signos vitales y somatometría</legend><div class="rejilla">
          <label class="campo">Peso (kg)<input id="nota-peso" name="peso" type="number" step="0.001" min="0" inputmode="decimal"></label>
          <label class="campo">Longitud o talla (cm)<input id="nota-talla" name="talla" type="number" step="0.1" min="0" inputmode="decimal"></label>
          <label class="campo">Perímetro cefálico (cm)<input id="nota-pc" name="pc" type="number" step="0.1" min="0" inputmode="decimal"></label>
          <label class="campo">Temperatura (°C)<input id="nota-temperatura" name="temperatura" type="number" step="0.1" inputmode="decimal"></label>
          <label class="campo">Frecuencia cardiaca${ref ? h` <span class="nv-ref">Referencia ${ref.fc[0]}–${ref.fc[1]}</span>` : ""}<input id="nota-fc" name="fc" type="number" inputmode="numeric"></label>
          <label class="campo">Frecuencia respiratoria${ref ? h` <span class="nv-ref">Referencia ${ref.fr[0]}–${ref.fr[1]}</span>` : ""}<input id="nota-fr" name="fr" type="number" inputmode="numeric"></label>
          <label class="campo">Saturación de O₂ (%)<input id="nota-sat" name="sat" type="number" inputmode="numeric"></label>
          <label class="campo">TA sistólica<input id="nota-pas" name="pas" type="number" inputmode="numeric"></label>
          <label class="campo">TA diastólica<input id="nota-pad" name="pad" type="number" inputmode="numeric"></label>
          <label class="campo">Presión arterial media<input id="nota-pam" readonly tabindex="-1" placeholder="Se calcula sola"></label>
        </div></fieldset>
        <label class="campo">Exploración física<textarea id="nota-exploracion" name="exploracion"></textarea></label>
        <fieldset><legend>Diagnósticos</legend><div class="pila">
          <div id="zona-cie"></div>
          <label class="campo">Notas del diagnóstico (impresión diagnóstica, diagnósticos sin código)<textarea id="nota-diagnosticos" name="diagnosticos"></textarea></label>
          <div id="zona-guias"></div>
        </div></fieldset>
        <label class="campo">Plan e indicaciones<textarea id="nota-plan" name="plan"></textarea></label>
        <label class="campo" style="max-width:260px">Próxima cita<input id="nota-proxima" name="proxima_cita" type="date"></label>
        <fieldset><legend>Receta</legend>
          ${listasReceta()}
          <p class="tenue chico">Se imprime aparte con tu diseño. Escribe el nombre y elige del catálogo de ${totalMedicamentos} medicamentos, o escribe cualquier otro. Déjala vacía si esta consulta no lleva receta.</p>
          <div id="lista-medicamentos">${filaMedicamento(0)}</div>
          <button class="boton secundario" type="button" id="b-agregar-medicamento" style="margin-top:12px">${icono("mas")}Agregar otro medicamento</button>
        </fieldset>
        <p class="tenue chico">Una vez guardada, la nota no se puede modificar: solo anular y registrar otra. Así el expediente conserva su historia.</p>
        <p class="error" data-error role="alert"></p>
        <div class="fila"><button class="boton" type="submit">Guardar nota</button><a class="boton secundario" href="#paciente/${id}">Cancelar</a></div>
      </form>`),
  );
  const formulario = estado.raiz.querySelector("#f-nota");
  const pam = formulario.querySelector("#nota-pam");
  formulario.addEventListener("input", (e) => {
    if (e.target.name === "pas" || e.target.name === "pad") {
      const valor = presionMedia(formulario.pas.value, formulario.pad.value);
      pam.value = valor ? `${valor} mmHg` : "";
    }
  });
  const zonaMedicamentos = estado.raiz.querySelector("#lista-medicamentos");
  const primera = zonaMedicamentos?.querySelector("[data-medicamento]");
  if (primera) conectarFilaMedicamento(primera, 0);
  estado.raiz.querySelector("#b-agregar-medicamento")?.addEventListener("click", () => {
    const i = contador++;
    const contenedor = document.createElement("div");
    pintar(contenedor, filaMedicamento(i));
    const fila = contenedor.firstElementChild;
    zonaMedicamentos.appendChild(fila);
    conectarFilaMedicamento(fila, i);
    fila.querySelector('[name="med_nombre"]').focus();
  });
  zonaMedicamentos?.addEventListener("click", (e) => {
    if (e.target.closest("[data-quitar-medicamento]")) e.target.closest("[data-medicamento]").remove();
  });
  const zonaCie = estado.raiz.querySelector("#zona-cie");
  const cie = zonaCie ? selectorCie(zonaCie, { prefijo: "nota-cie", alCambiar: (lista) => pintar(estado.raiz.querySelector("#zona-guias"), panelGuias(lista)) }) : null;

  alEnviar("#f-nota", async (valores, form) => {
    const signos = {};
    for (const clave of ["peso", "talla", "pc", "temperatura", "fc", "fr", "sat", "pas", "pad"]) {
      if (valores[clave]) signos[clave] = valores[clave];
    }
    if (signos.pas && signos.pad) {
      signos.pam = presionMedia(signos.pas, signos.pad);
      signos.ta = `${signos.pas}/${signos.pad}`;
    }
    const hayMedidas = !!(signos.peso || signos.talla || signos.pc);
    const autor = autorActual();
    const envio = [];

    const idNota = cripto.nuevoId();
    const cie10 = cie?.valor() ?? [];
    const nota = { ...autor, motivo: valores.motivo, evolucion: valores.evolucion, exploracion: valores.exploracion, cie10, diagnosticos: valores.diagnosticos, plan: valores.plan, proxima_cita: valores.proxima_cita, signos };
    envio.push({ id: idNota, tipo: "consulta", cifrado: await cripto.cifrarJson(estado.llave, nota, contextoDe("consulta", idNota)) });

    const medicamentos = [...form.querySelectorAll("[data-medicamento]")]
      .map((fila) => {
        const leer = (n) => fila.querySelector(`[name="med_${n}"]`).value.trim();
        return { nombre: leer("nombre"), presentacion: leer("presentacion"), dosis: leer("dosis"), via: leer("via"), frecuencia: leer("frecuencia"), duracion: leer("duracion"), indicaciones: leer("indicaciones") };
      })
      .filter((m) => m.nombre);
    if (medicamentos.length) {
      const idReceta = cripto.nuevoId();
      const diagnostico = [textoCie(cie10), valores.diagnosticos].filter(Boolean).join("; ");
      const receta = { ...autor, consulta_id: idNota, medicamentos, cie10, diagnostico, indicaciones: valores.plan, proxima_cita: valores.proxima_cita, peso: signos.peso, talla: signos.talla };
      envio.push({ id: idReceta, tipo: "receta", cifrado: await cripto.cifrarJson(estado.llave, receta, contextoDe("receta", idReceta)) });
    }
    if (hayMedidas) {
      const idMedidas = cripto.nuevoId();
      const medidas = { peso: signos.peso, talla: signos.talla, pc: signos.pc, fecha: new Date().toISOString(), consulta_id: idNota };
      envio.push({ id: idMedidas, tipo: "somatometria", cifrado: await cripto.cifrarJson(estado.llave, medidas, contextoDe("somatometria", idMedidas)) });
    }
    await api("POST", `/api/pacientes/${id}/registros`, { registros: envio });
    await cargarPacientes(true);
    navegar(`paciente/${id}/notas`);
  });
}

// ---------------------------------------------------------------------------
// Documentos médicos
// ---------------------------------------------------------------------------

/** Lo que el expediente ya sabe se ofrece de inicio; el médico lo revisa antes de guardar. */
function prellenado(clave, paciente, registros) {
  const d = paciente.datos;
  const medidas = registros.filter((r) => r.tipo === "somatometria" && r.datos && !r.anulado_en).sort((a, b) => new Date(b.datos.fecha || b.creado_en) - new Date(a.datos.fecha || a.creado_en));
  const ultimo = medidas[0]?.datos;
  const signos = ultimo ? textoSignos(ultimo) : "";
  const hospital = d.hospital ?? d.egresos?.at(-1) ?? null;
  const gramos = (kg) => (kg ? String(Math.round(parseFloat(kg) * 1000)) : "");
  switch (clave) {
    case "nacimiento":
      return {
        fecha: d.nacimiento,
        hora: d.hora_nacimiento,
        lugar: d.lugar_nacimiento,
        via: d.via_nacimiento,
        madre: d.tutor,
        sexo: SEXOS[d.sexo],
        semanas: d.semanas,
        apgar1: d.apgar1,
        apgar5: d.apgar5,
        peso: gramos(d.peso_nacer),
        talla: d.talla_nacer,
        pc: d.pc_nacer,
      };
    case "egreso_rn": {
      const aplicadas = registros.filter((r) => r.tipo === "vacuna" && r.datos && !r.anulado_en).map((r) => r.datos.nombre);
      return { fecha_ingreso: hospital?.ingreso ?? d.nacimiento, peso_nacer: gramos(d.peso_nacer), peso_egreso: gramos(ultimo?.peso), vacunas: aplicadas.join(", ") };
    }
    case "ingreso":
      return { fecha: hospital?.ingreso, servicio: hospital?.servicio, cama: hospital?.cama, signos };
    case "evolucion_hosp":
      return { dia_estancia: d.hospital ? String(diaEstancia(d.hospital)) : "", cama: d.hospital?.cama, signos };
    case "egreso":
      return { fecha_ingreso: hospital?.ingreso };
    case "urgencias":
      return { signos };
    default:
      return {};
  }
}

async function vistaDocumento(argumento) {
  const [id, clave] = argumento.split("/");
  const plantilla = PLANTILLAS[clave];
  if (!plantilla) throw new Error("No conocemos ese tipo de documento.");
  if (!esMedico()) throw new Error("Solo los médicos pueden emitir documentos.");
  if (plantilla.modulo && !tieneModulo(plantilla.modulo)) throw new Error("Este documento no está incluido en tu plan.");
  const paciente = await pacientePorId(id);
  const d = paciente.datos;
  const necesitaRegistros = ["egreso_rn", "ingreso", "evolucion_hosp", "urgencias"].includes(clave);
  const registros = necesitaRegistros ? await cargarRegistros(id) : [];
  const iniciales = {};
  for (const c of plantilla.campos) if (c.deFicha) iniciales[c.id] = [d.patologicos, d.heredofamiliares, d.antecedentes].filter(Boolean).join("\n");
  if (clave === "certificado") iniciales.grupo_sanguineo = d.grupo_sanguineo ?? "";
  for (const [k, v] of Object.entries(prellenado(clave, paciente, registros))) if (v !== undefined && v !== null && v !== "") iniciales[k] = v;
  if (estado.prefill?.pacienteId === id && estado.prefill?.clave === clave) {
    for (const [k, v] of Object.entries(estado.prefill.valores)) if (v !== undefined && v !== null && v !== "") iniciales[k] = v;
    estado.prefill = null;
  }

  pintar(
    estado.raiz,
    marco(h`
      <a class="nv-volver" href="#paciente/${id}/documentos">← ${paciente.nombre}</a>
      ${encabezado(plantilla.grupo ?? "Documento", plantilla.nombre, `${paciente.nombre} · ${textoEdadPaciente(d)}`)}
      <form id="f-documento" class="superficie pila">
        <div class="rejilla">${camposPlantilla(clave, iniciales)}</div>
        ${plantilla.cie ? h`<fieldset><legend>Diagnóstico</legend><div id="zona-cie-doc"></div></fieldset>` : ""}
        <p class="tenue chico">El documento se guarda cifrado en el expediente y no se puede modificar: solo anular y emitir otro. Se imprime con el diseño de tu marca.</p>
        <p class="error" data-error role="alert"></p>
        <div class="fila">
          <button class="boton" type="submit">Guardar y ver</button>
          <button class="boton secundario" type="button" id="b-vista-previa">Vista previa</button>
          <a class="boton fantasma" href="#paciente/${id}/documentos">Cancelar</a>
        </div>
      </form>
      <div id="vista-documento"></div>`),
  );

  const formulario = estado.raiz.querySelector("#f-documento");
  const zonaCie = estado.raiz.querySelector("#zona-cie-doc");
  const cie = zonaCie ? selectorCie(zonaCie, { prefijo: "doc-cie" }) : null;
  const armar = () => {
    const campos = leerCampos(clave, formulario);
    return { plantilla: clave, titulo: clave === "libre" ? campos.titulo : plantilla.titulo, campos, cie10: cie?.valor() ?? [] };
  };
  estado.raiz.querySelector("#b-vista-previa").addEventListener("click", () => {
    const zona = estado.raiz.querySelector("#vista-documento");
    pintar(zona, h`<section class="superficie pila"><h2>Vista previa</h2>${vistaHojaDocumento({ datos: armar(), creado_en: new Date().toISOString() }, paciente)}</section>`);
    zona.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  alEnviar("#f-documento", async () => {
    const documento = { ...armar(), ...autorActual() };
    const idDocumento = cripto.nuevoId();
    await api("POST", `/api/pacientes/${id}/registros`, {
      registros: [{ id: idDocumento, tipo: "documento", cifrado: await cripto.cifrarJson(estado.llave, documento, contextoDe("documento", idDocumento)) }],
    });
    estado.documentoAbrir = idDocumento;
    navegar(`paciente/${id}/documentos`);
  });
}

// ---------------------------------------------------------------------------
// Hospital y UCIN
// ---------------------------------------------------------------------------

function exigirSeccion(modulo) {
  if (!esMedico()) throw new Error("Esta sección es solo para médicos.");
  if (!tieneModulo(modulo)) throw new Error("Esta sección no está incluida en tu plan. Puedes cambiar de plan en Ajustes.");
}

async function vistaHospital() {
  exigirSeccion("hospital");
  const lista = await cargarPacientes();
  const internados = hospitalizados(lista).sort((a, b) => a.datos.hospital.ingreso.localeCompare(b.datos.hospital.ingreso));
  const limite = sumarDias(hoyTexto(), -30);
  const egresados = lista
    .filter((p) => (p.datos.egresos ?? []).some((e) => e.egreso >= limite))
    .map((p) => ({ p, e: [...p.datos.egresos].sort((a, b) => b.egreso.localeCompare(a.egreso))[0] }))
    .sort((a, b) => b.e.egreso.localeCompare(a.e.egreso));
  const detalles = await Promise.all(
    internados.map(async (p) => {
      const registros = await cargarRegistros(p.id).catch(() => []);
      const medida = registros
        .filter((r) => r.tipo === "somatometria" && r.datos?.peso && !r.anulado_en)
        .sort((a, b) => new Date(b.datos.fecha || b.creado_en) - new Date(a.datos.fecha || a.creado_en))[0];
      const nota = registros.find((r) => r.tipo === "documento" && ["ingreso", "evolucion_hosp"].includes(r.datos?.plantilla) && !r.anulado_en);
      const evolucionHoy = registros.some((r) => r.tipo === "documento" && r.datos?.plantilla === "evolucion_hosp" && !r.anulado_en && r.datos.campos?.fecha === hoyTexto());
      return { p, peso: medida?.datos.peso, dx: nota?.datos.cie10?.length ? textoCie(nota.datos.cie10) : "", evolucionHoy };
    }),
  );
  const tarjeta = ({ p, peso, dx, evolucionHoy }) => {
    const hosp = p.datos.hospital;
    const sdg = Number(p.datos.semanas);
    const dias = diasDeVida(p.datos);
    const epm = sdg > 0 && sdg < 37 && dias >= 0 && dias < 730 ? sdg + dias / 7 : null;
    return h`<section class="superficie pila">
      <div class="fila">${avatar(p)}<div class="pila-chica" style="gap:2px"><a href="#paciente/${p.id}"><strong>${p.nombre}</strong></a>
        <span class="chico tenue">${hosp.servicio}${hosp.cama ? ` · cama ${hosp.cama}` : ""} · ingreso ${fecha(`${hosp.ingreso}T12:00:00`)}</span></div>
        <span style="margin-left:auto">${pildora(`Día ${diaEstancia(hosp)}`, "coral")}</span></div>
      <div class="nv-zcaja">
        <div><span class="chico tenue">Peso actual</span><span class="n">${peso ? h`${peso} <small>kg</small>` : "—"}</span></div>
        <div><span class="chico tenue">${epm ? "Edad posmenstrual" : "Edad"}</span><span class="n">${epm ? h`${Math.floor(epm)} <small>sem ${Math.round((epm % 1) * 7)} d</small>` : edadTexto(p.datos.nacimiento) || "—"}</span></div>
      </div>
      ${dx ? h`<p class="chico"><strong>Diagnósticos:</strong> ${dx}</p>` : ""}
      ${evolucionHoy ? h`<p>${pildora("Nota de evolución de hoy registrada", "ok")}</p>` : h`<p>${pildora("Falta la nota de evolución de hoy", "alerta")}</p>`}
      <div class="fila">
        ${puedeEscribir() ? h`<a class="boton chico" href="#documento/${p.id}/evolucion_hosp">${icono("nota")}Nota de evolución</a>
        <a class="boton secundario chico" href="#signos/${p.id}">${icono("pulso")}Signos</a>
        <button class="boton coral chico" data-accion="egresar" data-id="${p.id}">Egreso</button>` : ""}
        <a class="boton fantasma chico" href="#paciente/${p.id}">Expediente</a>
      </div>
    </section>`;
  };
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado("Hospitalización", "Hospital y UCIN", "Pacientes internados con su día de estancia, su peso y su nota del día.", puedeEscribir() ? h`<button class="boton" data-accion="ingresar-paciente">${icono("mas")}Ingresar paciente</button>` : "")}
      ${detalles.length
        ? h`<div class="nv-rejilla g2">${detalles.map(tarjeta)}</div>`
        : h`<div class="superficie">${vacio("No hay pacientes internados.", "Usa «Ingresar paciente» para abrir la nota de ingreso con los datos ya puestos.")}</div>`}
      ${egresados.length
        ? h`<section class="superficie pila"><h3>Egresos de los últimos 30 días</h3><div class="nv-lista">${egresados.map(({ p, e }) =>
            renglonPaciente(p, pildora(`Egreso ${fecha(`${e.egreso}T12:00:00`)} · ${e.motivo ?? ""}`, "gris")),
          )}</div></section>`
        : ""}
      <p class="chico tenue">El servicio, la cama y las fechas viajan cifrados en la ficha del paciente; los diagnósticos, en las notas, que solo leen los médicos.</p>`),
  );
}

async function dialogoIngreso() {
  const lista = await cargarPacientes();
  const disponibles = lista.filter((p) => !(p.datos.hospital && !p.datos.hospital.egreso));
  ventana(h`${encabezadoVentana("Ingresar paciente")}
    <form id="f-ingreso" class="pila">
      ${disponibles.length
        ? h`<label class="campo">Paciente<select id="ingreso-paciente" name="paciente" required>${disponibles.map((p) => h`<option value="${p.id}">${p.nombre} · ${edadTexto(p.datos.nacimiento)}</option>`)}</select></label>`
        : h`<p class="aviso">Primero registra al paciente. <a href="#ficha/nueva">Registrar paciente</a></p>`}
      <div class="rejilla">
        <label class="campo">Servicio<select id="ingreso-servicio" name="servicio">${SERVICIOS.map((s) => h`<option>${s}</option>`)}</select></label>
        <label class="campo">Cama o cuna<input id="ingreso-cama" name="cama" maxlength="20"></label>
        <label class="campo">Fecha de ingreso<input id="ingreso-fecha" name="ingreso" type="date" required value="${hoyTexto()}" max="${hoyTexto()}"></label>
      </div>
      <p class="chico tenue">Al guardar se abre la nota de ingreso hospitalario (NOM-004, 8.1). Recuerda la carta de consentimiento informado de ingreso.</p>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton" type="submit" ${disponibles.length ? "" : crudo("disabled")}>Ingresar y escribir la nota</button><button class="boton secundario" type="button" data-accion="cerrar-ventana">Cancelar</button></div>
    </form>`);
  alEnviar("#f-ingreso", async (valores) => {
    const p = await pacientePorId(valores.paciente);
    const hospital = { servicio: valores.servicio, cama: valores.cama, ingreso: valores.ingreso };
    await guardarPaciente(p.id, { ...p.datos, hospital }, false);
    estado.prefill = { pacienteId: p.id, clave: "ingreso", valores: { fecha: valores.ingreso, servicio: valores.servicio, cama: valores.cama } };
    cerrarVentana();
    navegar(`documento/${p.id}/ingreso`);
  });
}

async function dialogoEgreso(id) {
  const p = await pacientePorId(id);
  const hosp = p.datos.hospital;
  if (!hosp) return;
  ventana(h`${encabezadoVentana(`Egreso de ${p.nombre}`)}
    <form id="f-egreso" class="pila">
      <p class="tenue">${hosp.servicio}${hosp.cama ? `, cama ${hosp.cama}` : ""}. Ingresó el ${fecha(`${hosp.ingreso}T12:00:00`)}.</p>
      <div class="rejilla">
        <label class="campo">Fecha de egreso<input id="egreso-fecha" name="egreso" type="date" required value="${hoyTexto()}" min="${hosp.ingreso}"></label>
        <label class="campo">Motivo<select id="egreso-motivo" name="motivo">${["Mejoría", "Alta por buena evolución", "Curación", "Traslado a otra unidad", "Alta voluntaria", "Defunción"].map((m) => h`<option>${m}</option>`)}</select></label>
      </div>
      <p class="chico tenue">Al guardar se abre la nota de egreso${diasDeVida(p.datos) <= 28 ? " del recién nacido" : ""} con las fechas ya puestas.</p>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton coral" type="submit">Dar de alta y escribir la nota</button><button class="boton secundario" type="button" data-accion="cerrar-ventana">Cancelar</button></div>
    </form>`);
  alEnviar("#f-egreso", async (valores) => {
    const egresos = [...(p.datos.egresos ?? []), { ...hosp, egreso: valores.egreso, motivo: valores.motivo }];
    await guardarPaciente(p.id, { ...p.datos, hospital: null, egresos }, false);
    const clave = valores.motivo === "Defunción" ? "defuncion" : diasDeVida(p.datos) <= 28 ? "egreso_rn" : "egreso";
    const fechas = clave === "defuncion" ? { fecha: valores.egreso } : { fecha_ingreso: hosp.ingreso, fecha_egreso: valores.egreso, motivo: valores.motivo === "Traslado a otra unidad" && clave === "egreso_rn" ? "Traslado" : valores.motivo };
    estado.prefill = { pacienteId: p.id, clave, valores: fechas };
    cerrarVentana();
    navegar(`documento/${p.id}/${clave}`);
  });
}

// ---------------------------------------------------------------------------
// Nacimientos
// ---------------------------------------------------------------------------

async function vistaNacimientos() {
  exigirSeccion("pediatria");
  const lista = await cargarPacientes();
  const nacidos = recienNacidos(lista).sort((a, b) => b.datos.nacimiento.localeCompare(a.datos.nacimiento));
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado("Neonatología", "Nacimientos", "Registra al bebé en un paso: se crea su expediente, su primera medida en la curva y la nota de nacimiento con los datos ya puestos.", puedeEscribir() ? h`<button class="boton" data-accion="registrar-nacimiento">${icono("bebe")}Registrar nacimiento</button>` : "")}
      <section class="superficie pila"><h3>Recién nacidos de los últimos 28 días</h3>
        ${nacidos.length
          ? h`<div class="nv-lista">${nacidos.map((p) => {
              const d = p.datos;
              const sub = [`Nació el ${fecha(`${d.nacimiento}T12:00:00`)}`, d.semanas && `${d.semanas} semanas`, d.peso_nacer && `${Math.round(parseFloat(d.peso_nacer) * 1000)} g`, d.tutor && `madre: ${d.tutor}`].filter(Boolean).join(" · ");
              return h`<div class="nv-renglon">${avatar(p)}<span class="cuerpo"><a class="t" href="#paciente/${p.id}">${p.nombre}</a><span class="s">${sub}</span></span>
                <span class="acciones">${d.hospital && !d.hospital.egreso ? pildora(d.hospital.servicio, "coral") : ""}
                  ${puedeEscribir() ? h`<a class="boton secundario chico" href="#documento/${p.id}/nacimiento">Nota de nacimiento</a>
                  <a class="boton coral chico" href="#documento/${p.id}/egreso_rn">Egreso</a>` : ""}
                  <a class="boton fantasma chico" href="#paciente/${p.id}">Expediente</a></span></div>`;
            })}</div>`
          : vacio("Sin recién nacidos registrados.", "Al registrar un nacimiento se crea el expediente con su peso al nacer en la curva.")}
      </section>
      <p class="chico tenue">Los datos del nacimiento se cifran en tu navegador. La nota de nacimiento sigue la NOM-007-SSA2-2016.</p>`),
  );
}

function dialogoNacimiento() {
  ventana(
    h`${encabezadoVentana("Registrar nacimiento")}
    <form id="f-nacimiento" class="pila">
      <div class="rejilla">
        <label class="campo">Nombre completo de la madre<input id="rn-madre" name="madre" required maxlength="160"></label>
        <label class="campo">WhatsApp de la familia<input id="rn-telefono" name="telefono" type="tel" maxlength="20"></label>
      </div>
      <div class="rejilla">
        <label class="campo">Nombre(s) del bebé<input id="rn-nombres" name="nombres" required value="Recién nacido"></label>
        <label class="campo">Primer apellido<input id="rn-apellido1" name="apellido1" required></label>
        <label class="campo">Segundo apellido<input id="rn-apellido2" name="apellido2"></label>
        <label class="campo">Sexo<select id="rn-sexo" name="sexo" required><option value="F">Femenino</option><option value="M">Masculino</option></select></label>
        <label class="campo">Fecha<input id="rn-fecha" name="nacimiento" type="date" required value="${hoyTexto()}" max="${hoyTexto()}"></label>
        <label class="campo">Hora<input id="rn-hora" name="hora" type="time"></label>
        <label class="campo">Semanas de gestación<input id="rn-semanas" name="semanas" type="number" min="22" max="44" required value="39"></label>
        <label class="campo">Peso (g)<input id="rn-peso" name="peso" type="number" min="300" max="7000" required></label>
        <label class="campo">Longitud (cm)<input id="rn-talla" name="talla" type="number" min="20" max="65" step="0.1"></label>
        <label class="campo">Perímetro cefálico (cm)<input id="rn-pc" name="pc" type="number" min="15" max="45" step="0.1"></label>
        <label class="campo">Apgar al minuto<input id="rn-apgar1" name="apgar1" type="number" min="0" max="10"></label>
        <label class="campo">Apgar a los 5 minutos<input id="rn-apgar5" name="apgar5" type="number" min="0" max="10"></label>
        <label class="campo">Vía de nacimiento<select id="rn-via" name="via"><option>Parto eutócico</option><option>Cesárea</option><option>Parto instrumentado</option></select></label>
        <label class="campo">Hospital o lugar<input id="rn-lugar" name="lugar" maxlength="160"></label>
      </div>
      <label class="marcar"><input type="checkbox" id="rn-ucin" name="ucin"> Ingresa a UCIN</label>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton" type="submit">Crear expediente y nota de nacimiento</button><button class="boton secundario" type="button" data-accion="cerrar-ventana">Cancelar</button></div>
    </form>`,
    { ancho: true },
  );
  const formulario = estado.raiz.querySelector("#f-nacimiento");
  formulario.madre.addEventListener("input", () => {
    const partes = formulario.madre.value.trim().split(/\s+/);
    if (partes.length >= 3 && !formulario.apellido1.dataset.tocado) {
      formulario.apellido1.value = partes.at(-2);
      formulario.apellido2.value = partes.at(-1);
    }
  });
  formulario.apellido1.addEventListener("input", () => (formulario.apellido1.dataset.tocado = "1"));
  alEnviar("#f-nacimiento", async (v) => {
    const pesoKg = (Number(v.peso) / 1000).toFixed(3);
    const datos = {
      nombres: v.nombres,
      apellido1: v.apellido1,
      apellido2: v.apellido2,
      nacimiento: v.nacimiento,
      sexo: v.sexo,
      semanas: v.semanas,
      peso_nacer: pesoKg,
      talla_nacer: v.talla,
      pc_nacer: v.pc,
      hora_nacimiento: v.hora,
      via_nacimiento: v.via,
      lugar_nacimiento: v.lugar,
      apgar1: v.apgar1,
      apgar5: v.apgar5,
      tutor: v.madre,
      telefono: v.telefono,
      perinatales: `Nacimiento a las ${v.semanas} semanas de gestación por ${v.via.toLowerCase()}. Peso ${v.peso} g${v.talla ? `, longitud ${v.talla} cm` : ""}${v.pc ? `, perímetro cefálico ${v.pc} cm` : ""}${v.apgar1 || v.apgar5 ? `. Apgar ${v.apgar1 || "—"}/${v.apgar5 || "—"}` : ""}.`,
      ...(v.ucin ? { hospital: { servicio: "UCIN", cama: "", ingreso: v.nacimiento } } : {}),
    };
    const id = cripto.nuevoId();
    await guardarPaciente(id, datos, true);
    const momento = new Date(`${v.nacimiento}T${v.hora || "12:00"}:00`).toISOString();
    await guardarRegistros(id, [{ tipo: "somatometria", contenido: { fecha: momento, peso: pesoKg, talla: v.talla || undefined, pc: v.pc || undefined, notas: "Medidas al nacer", ...autorActual() } }]);
    estado.prefill = { pacienteId: id, clave: "nacimiento", valores: {} };
    cerrarVentana();
    navegar(`documento/${id}/nacimiento`);
  });
}

// ---------------------------------------------------------------------------
// Agenda y cobros
// ---------------------------------------------------------------------------

async function cargarCitas(desde, hasta) {
  const { citas } = await api("GET", `/api/citas?desde=${desde}&hasta=${hasta}`);
  const salida = [];
  for (const c of citas) {
    try {
      const datos = await cripto.descifrarJson(estado.llave, c.cifrado, contextoDe("cita", c.id));
      const cita = { id: c.id, dia: c.dia, datos, creado_en: c.creado_en };
      estado.citas.set(c.id, cita);
      salida.push(cita);
    } catch {
      // Una cita que no abre con esta llave no se muestra.
    }
  }
  return salida;
}

async function guardarCita(cita, nueva) {
  const cifrado = await cripto.cifrarJson(estado.llave, cita.datos, contextoDe("cita", cita.id));
  const r = nueva ? await api("POST", "/api/citas", { id: cita.id, dia: cita.dia, cifrado }) : await api("PUT", `/api/citas/${cita.id}`, { dia: cita.dia, cifrado });
  const guardada = { ...cita, dia: r.cita.dia };
  estado.citas.set(cita.id, guardada);
  return guardada;
}

const citaPorId = (id) => {
  const c = estado.citas.get(id);
  if (!c) throw new Error("No encontramos esta cita. Vuelve a abrir la agenda.");
  return c;
};

function contextoMensaje(cita) {
  const m = marcaActual();
  return { cita: { ...cita.datos, dia: cita.dia, id: cita.id }, consultorio: estado.sesion.consultorio.nombre, medico: m.medico_nombre, liga: m.liga_pago };
}

async function vistaAgenda(argumento) {
  if (!tieneModulo("agenda")) throw new Error("La agenda no está incluida en tu plan.");
  const pedido = /^\d{4}-\d{2}-\d{2}$/.test(argumento ?? "") ? argumento : null;
  const dia = pedido ?? estado.agendaDia ?? hoyTexto();
  estado.agendaDia = dia;
  const lunes = lunesDe(dia);
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const hoy = hoyTexto();
  const manana = sumarDias(hoy, 1);
  // Se pide la semana que se mira y, aparte, la ventana de hoy (seguimientos y confirmaciones de mañana).
  const semanaRango = [lunes, sumarDias(lunes, 6)];
  const hoyRango = [sumarDias(hoy, -7), manana];
  const solapan = !(semanaRango[1] < hoyRango[0] || hoyRango[1] < semanaRango[0]);
  const lotes = solapan
    ? [await cargarCitas(semanaRango[0] < hoyRango[0] ? semanaRango[0] : hoyRango[0], semanaRango[1] > hoyRango[1] ? semanaRango[1] : hoyRango[1])]
    : [await cargarCitas(...semanaRango), await cargarCitas(...hoyRango)];
  const citas = [...new Map(lotes.flat().map((c) => [c.id, c])).values()];
  const delDia = citas.filter((c) => c.dia === dia).sort((a, b) => (a.datos.hora ?? "").localeCompare(b.datos.hora ?? ""));
  const horas = Array.from({ length: 13 }, (_, i) => String(8 + i).padStart(2, "0"));
  const fueraDeHorario = delDia.filter((c) => !horas.includes((c.datos.hora ?? "").slice(0, 2)));
  const confirmarManana = citas.filter((c) => c.dia === manana && !["cancelada"].includes(c.datos.estado));
  const seguimiento = citas.filter((c) => c.datos.estado === "atendida" && !c.datos.seguimiento && c.dia >= sumarDias(hoy, -7) && c.dia <= hoy);
  const botonCita = (c) => {
    const e = ESTADOS_CITA[c.datos.estado] ?? ESTADOS_CITA.pendiente;
    return h`<button type="button" class="nv-cita ${c.datos.estado ?? "pendiente"}" data-accion="abrir-cita" data-id="${c.id}">
      <b>${c.datos.hora ?? ""}</b><span>${c.datos.nombre || "Paciente"}</span><span class="chico tenue">${c.datos.tipo ?? ""}</span>
      <span style="margin-left:auto" class="fila">${pildora(e.texto, e.clase)}${c.datos.pago?.estado === "pagado" ? pildora("Pagado", "ok") : c.datos.costo ? pildora("Pago pendiente", "coral") : ""}</span></button>`;
  };
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado(
        "Agenda",
        "Agenda",
        fechaLarga(dia),
        h`<button class="boton fantasma chico" data-accion="ir-dia" data-dia="${sumarDias(dia, -7)}">${icono("volver")}Semana</button>
          <button class="boton fantasma chico" data-accion="ir-dia" data-dia="${hoy}">Hoy</button>
          <button class="boton fantasma chico" data-accion="ir-dia" data-dia="${sumarDias(dia, 7)}">Semana${icono("adelante")}</button>
          ${puedeEscribir() ? h`<button class="boton" data-accion="nueva-cita" data-dia="${dia}">${icono("mas")}Agendar cita</button>` : ""}`,
      )}
      <div class="nv-semana" role="group" aria-label="Días de la semana">${semana.map((s) => {
        const n = citas.filter((c) => c.dia === s && c.datos.estado !== "cancelada").length;
        return h`<button type="button" class="nv-dia-boton" data-accion="ir-dia" data-dia="${s}" aria-pressed="${s === dia ? "true" : "false"}" aria-label="${fechaLarga(s)}: ${n} ${n === 1 ? "cita" : "citas"}">
          <i>${DIAS_CORTOS[deTexto(s).getDay()]}</i><b>${deTexto(s).getDate()}</b><span class="nv-puntos">${Array.from({ length: Math.min(n, 4) }, () => h`<span></span>`)}</span></button>`;
      })}</div>
      <div class="nv-rejilla lado">
        <section class="superficie pila"><h3>${fechaMedia(dia)}${dia === hoy ? " · hoy" : ""}</h3>
          ${fueraDeHorario.length ? h`<div class="pila-chica">${fueraDeHorario.map(botonCita)}</div>` : ""}
          <div class="nv-horario">${horas.map((hh) => {
            const enHora = delDia.filter((c) => (c.datos.hora ?? "").slice(0, 2) === hh);
            return h`<div class="hora">${hh}:00</div><div class="hueco">${enHora.map(botonCita)}
              ${puedeEscribir() ? h`<button type="button" class="agregar" data-accion="nueva-cita" data-dia="${dia}" data-hora="${hh}:00">+ Agendar a las ${hh}:00</button>` : ""}</div>`;
          })}</div>
        </section>
        <div class="nv-columna">
          <section class="superficie pila"><h3>Confirmaciones de mañana</h3>
            ${confirmarManana.length
              ? h`<div class="nv-lista">${confirmarManana.map((c) => h`<div class="nv-renglon"><span class="cuerpo"><span class="t">${c.datos.hora} · ${c.datos.nombre}</span><span class="s">${c.datos.tutor ?? ""}</span></span>
                  <span class="acciones">${botonWhatsApp(c.datos.telefono, mensaje("recordatorio", contextoMensaje(c)), "Recordar", "chico")}</span></div>`)}</div>`
              : vacio("Nada que recordar", "Las citas de mañana aparecen aquí para enviar el recordatorio.")}
          </section>
          <section class="superficie pila"><h3>Seguimiento después de la consulta</h3>
            ${seguimiento.length
              ? h`<div class="nv-lista">${seguimiento.map((c) => h`<div class="nv-renglon"><span class="cuerpo"><span class="t">${c.datos.nombre}</span><span class="s">Atendida el ${fechaMedia(c.dia)}</span></span>
                  <span class="acciones">${enlaceWhatsApp(c.datos.telefono, "x") ? h`<a class="boton wa chico" href="${enlaceWhatsApp(c.datos.telefono, mensaje("seguimiento", contextoMensaje(c)))}" target="_blank" rel="noopener noreferrer" data-accion="marcar-seguimiento" data-id="${c.id}">${icono("mensaje")}Preguntar</a>` : ""}</span></div>`)}</div>`
              : vacio("Sin seguimientos pendientes", "Las consultas atendidas de la última semana aparecen aquí.")}
          </section>
          <p class="chico tenue">La agenda se cifra en tu navegador: el servidor solo sabe qué día hay una cita, no la hora, el paciente ni el motivo.</p>
        </div>
      </div>`),
  );
  abrirCitaPendiente();
}

async function dialogoCita(cita, valoresIniciales = {}) {
  const lista = await cargarPacientes();
  const nueva = !cita;
  const m = marcaActual();
  const d = cita?.datos ?? { dia: valoresIniciales.dia, hora: valoresIniciales.hora ?? "10:00", duracion: 30, tipo: TIPOS_CITA[0], costo: m.costo_consulta ?? "", estado: "pendiente", ...valoresIniciales };
  const dia = cita?.dia ?? valoresIniciales.dia ?? hoyTexto();
  ventana(h`${encabezadoVentana(nueva ? "Agendar cita" : "Cambiar cita")}
    <form id="f-cita" class="pila">
      <div class="rejilla">
        <label class="campo" style="grid-column:1/-1">Paciente<select id="cita-paciente" name="paciente_id">
          <option value="">Paciente nuevo, sin expediente aún</option>
          ${lista.map((p) => h`<option value="${p.id}" ${p.id === d.paciente_id ? crudo("selected") : ""}>${p.nombre}${p.datos.nacimiento ? ` · ${edadTexto(p.datos.nacimiento)}` : ""}</option>`)}
        </select></label>
      </div>
      <div class="rejilla" id="cita-nuevo">
        <label class="campo">Nombre del paciente<input id="cita-nombre" name="nombre" value="${d.nombre ?? ""}" maxlength="160"></label>
        <label class="campo">Madre, padre o tutor<input id="cita-tutor" name="tutor" value="${d.tutor ?? ""}" maxlength="160"></label>
        <label class="campo">WhatsApp<input id="cita-telefono" name="telefono" type="tel" value="${d.telefono ?? ""}" maxlength="20"></label>
      </div>
      <div class="rejilla">
        <label class="campo">Tipo<select id="cita-tipo" name="tipo">${TIPOS_CITA.map((t) => h`<option ${t === d.tipo ? crudo("selected") : ""}>${t}</option>`)}</select></label>
        <label class="campo">Fecha<input id="cita-dia" name="dia" type="date" required value="${dia}"></label>
        <label class="campo">Hora<input id="cita-hora" name="hora" type="time" step="300" required value="${d.hora ?? "10:00"}"></label>
        <label class="campo">Duración<select id="cita-duracion" name="duracion">${[15, 20, 30, 45, 60].map((n) => h`<option value="${n}" ${Number(d.duracion) === n ? crudo("selected") : ""}>${n} min</option>`)}</select></label>
        <label class="campo">Costo (MXN)<input id="cita-costo" name="costo" type="number" min="0" step="1" value="${d.costo ?? ""}"></label>
      </div>
      <label class="campo">Notas para el consultorio<input id="cita-nota" name="nota" value="${d.nota ?? ""}" maxlength="300" placeholder="Sin datos clínicos: aquí lo administrativo"></label>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton" type="submit">${nueva ? "Agendar" : "Guardar cambios"}</button><button class="boton secundario" type="button" data-accion="cerrar-ventana">Cancelar</button></div>
    </form>`);
  const formulario = estado.raiz.querySelector("#f-cita");
  const rellenar = () => {
    const p = lista.find((x) => x.id === formulario.paciente_id.value);
    if (p) {
      formulario.nombre.value = p.nombre;
      formulario.tutor.value = p.datos.tutor ?? "";
      formulario.telefono.value = p.datos.telefono ?? "";
    }
  };
  formulario.paciente_id.addEventListener("change", rellenar);
  alEnviar("#f-cita", async (v) => {
    if (!v.paciente_id && !v.nombre) throw new Error("Elige un paciente o escribe el nombre del paciente nuevo.");
    const p = lista.find((x) => x.id === v.paciente_id);
    const ocupada = [...estado.citas.values()].find((c) => c.id !== cita?.id && c.dia === v.dia && c.datos.hora === v.hora && c.datos.estado !== "cancelada");
    if (ocupada && formulario.dataset.confirmado !== "1") {
      formulario.dataset.confirmado = "1";
      throw new Error(`Ya hay una cita a las ${v.hora} (${ocupada.datos.nombre}). Pulsa de nuevo para agendar de todos modos.`);
    }
    const datos = {
      ...(cita?.datos ?? { estado: "pendiente", pago: { estado: "pendiente" } }),
      paciente_id: v.paciente_id || null,
      nombre: p ? p.nombre : v.nombre,
      tutor: v.tutor,
      telefono: v.telefono,
      tipo: v.tipo,
      hora: v.hora,
      duracion: Number(v.duracion) || 30,
      costo: v.costo === "" ? null : Number(v.costo),
      nota: v.nota,
    };
    const guardada = await guardarCita({ id: cita?.id ?? cripto.nuevoId(), dia: v.dia, datos }, nueva);
    cerrarVentana();
    avisar(nueva ? "Cita agendada" : "Cita actualizada");
    estado.agendaDia = guardada.dia;
    estado.abrirCita = guardada.id;
    if (rutaActual() === `agenda/${guardada.dia}`) await renderizar();
    else navegar(`agenda/${guardada.dia}`);
  });
}

function detalleCita(id) {
  const cita = estado.citas.get(id);
  if (!cita) return;
  const d = cita.datos;
  const e = ESTADOS_CITA[d.estado] ?? ESTADOS_CITA.pendiente;
  const ctx = contextoMensaje(cita);
  const m = marcaActual();
  const pagado = d.pago?.estado === "pagado";
  ventana(h`${encabezadoVentana(d.nombre || "Cita")}
    <div class="fila">${pildora(e.texto, e.clase)}${pagado ? pildora(`Pagado · ${d.pago.metodo ?? ""}`, "ok") : d.costo ? pildora(`Pago pendiente · ${pesosMx(d.costo)}`, "coral") : ""}
      ${pildora(`${fechaLarga(cita.dia)} · ${d.hora}`, "gris")}${pildora(d.tipo ?? "", "gris")}</div>
    <p class="chico" style="margin-top:10px">Tutor: <strong>${d.tutor || "—"}</strong> · WhatsApp: <strong>${d.telefono || "—"}</strong>${d.nota ? ` · Nota: ${d.nota}` : ""}</p>
    <div class="nv-seccion">Comunicar</div>
    <div class="fila">
      ${d.telefono
        ? h`${botonWhatsApp(d.telefono, mensaje("confirmacion", ctx), "Confirmación")}${botonWhatsApp(d.telefono, mensaje("recordatorio", ctx), "Recordatorio")}
          <a class="boton wa" href="${enlaceWhatsApp(d.telefono, mensaje("seguimiento", ctx))}" target="_blank" rel="noopener noreferrer" data-accion="marcar-seguimiento" data-id="${cita.id}">${icono("mensaje")}Seguimiento</a>`
        : h`<span class="chico tenue">Agrega un WhatsApp para enviar confirmación y recordatorio.</span>`}
    </div>
    ${puedeEscribir()
      ? h`<div class="nv-seccion">Cobro</div>
        <div class="fila">
          ${!pagado && d.costo && m.liga_pago && d.telefono ? botonWhatsApp(d.telefono, mensaje("pago", ctx), "Enviar liga de pago") : ""}
          ${!pagado ? h`<button class="boton coral" type="button" data-accion="cita-pago" data-id="${cita.id}">${icono("dinero")}Registrar pago</button>` : h`<span class="chico">Pago de ${pesosMx(d.pago.monto)} registrado el ${fechaHora(d.pago.fecha)}${d.pago.referencia ? ` · ref. ${d.pago.referencia}` : ""}.</span>`}
          ${!m.liga_pago && esTitular() ? h`<a class="chico" href="#ajustes-marca">Agregar mi liga de pago</a>` : ""}
        </div>
        <div class="nv-seccion">Estado</div>
        <div class="fila">${Object.entries(ESTADOS_CITA)
          .filter(([k]) => k !== d.estado && k !== "pendiente")
          .map(([k, x]) => h`<button class="boton ${k === "cancelada" || k === "no_asistio" ? "peligro" : "secundario"}" type="button" data-accion="cita-estado" data-id="${cita.id}" data-estado="${k}">${x.texto}</button>`)}</div>`
      : ""}
    <div class="nv-seccion">Expediente y calendario</div>
    <div class="fila">
      ${d.paciente_id ? h`<a class="boton" href="#paciente/${d.paciente_id}">${icono("expediente")}Abrir expediente</a>` : puedeEscribir() ? h`<button class="boton" type="button" data-accion="cita-expediente" data-id="${cita.id}">${icono("mas")}Crear expediente</button>` : ""}
      ${d.paciente_id && esMedico() && puedeEscribir() ? h`<a class="boton secundario" href="#nueva-nota/${d.paciente_id}">${icono("nota")}Nota de evolución</a>` : ""}
      <button class="boton fantasma" type="button" data-accion="cita-ics" data-id="${cita.id}">${icono("agenda")}Agregar a mi calendario</button>
      ${puedeEscribir() ? h`<button class="boton fantasma" type="button" data-accion="cita-editar" data-id="${cita.id}">Cambiar fecha u hora</button>
      <button class="boton discreto" type="button" data-accion="cita-eliminar" data-id="${cita.id}">Eliminar</button>` : ""}
    </div>`);
}

function dialogoPago(id) {
  const cita = citaPorId(id);
  const d = cita.datos;
  ventana(h`${encabezadoVentana(`Registrar pago · ${d.nombre}`)}
    <form id="f-pago" class="pila">
      <div class="rejilla">
        <label class="campo">Monto (MXN)<input id="pago-monto" name="monto" type="number" min="0" step="1" required value="${d.costo ?? marcaActual().costo_consulta ?? ""}"></label>
        <label class="campo">Método<select id="pago-metodo" name="metodo">${METODOS_PAGO.map((x) => h`<option>${x}</option>`)}</select></label>
        <label class="campo">Referencia o folio<input id="pago-referencia" name="referencia" maxlength="80"></label>
      </div>
      <p class="error" data-error role="alert"></p>
      <div class="fila"><button class="boton coral" type="submit">Guardar pago</button><button class="boton secundario" type="button" data-accion="abrir-cita" data-id="${id}">Volver</button></div>
    </form>`);
  alEnviar("#f-pago", async (v) => {
    const datos = { ...d, pago: { estado: "pagado", monto: Number(v.monto) || 0, metodo: v.metodo, referencia: v.referencia, fecha: new Date().toISOString() } };
    if (datos.estado === "pendiente") datos.estado = "confirmada";
    const guardada = await guardarCita({ ...cita, datos }, false);
    avisar("Pago registrado. La cita quedó confirmada.");
    estado.abrirCita = guardada.id;
    await renderizar();
  });
}

async function vistaCobros() {
  if (!tieneModulo("agenda")) throw new Error("Los cobros vienen con la agenda, que no está incluida en tu plan.");
  const hoy = hoyTexto();
  const ahora = new Date();
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  const desde = sumarDias(inicioMes, -62);
  const citas = await cargarCitas(desde, sumarDias(hoy, 60));
  const m = marcaActual();
  const pagadas = citas.filter((c) => c.datos.pago?.estado === "pagado").sort((a, b) => new Date(b.datos.pago.fecha) - new Date(a.datos.pago.fecha));
  const esteMes = pagadas.filter((c) => {
    const f = new Date(c.datos.pago.fecha);
    return f.getFullYear() === ahora.getFullYear() && f.getMonth() === ahora.getMonth();
  });
  const cobradoMes = esteMes.reduce((s, c) => s + (Number(c.datos.pago.monto) || 0), 0);
  const sinPago = citas
    .filter((c) => c.dia >= hoy && c.datos.pago?.estado !== "pagado" && !["cancelada", "no_asistio"].includes(c.datos.estado))
    .sort((a, b) => `${a.dia} ${a.datos.hora}`.localeCompare(`${b.dia} ${b.datos.hora}`));
  const adeudos = citas.filter((c) => c.dia < hoy && c.datos.estado === "atendida" && c.datos.pago?.estado !== "pagado" && Number(c.datos.costo) > 0);
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado("Pagos por adelantado", "Cobros", "Envía la liga de pago con la cita; al registrar el pago, la cita queda confirmada.")}
      <div class="nv-rejilla g3">
        <div class="superficie nv-cifra"><span class="n">${pesosMx(cobradoMes)}</span><span class="l">Cobrado este mes (${esteMes.length} ${esteMes.length === 1 ? "pago" : "pagos"})</span></div>
        <div class="superficie nv-cifra coral"><span class="n">${sinPago.length}</span><span class="l">Citas próximas sin pago</span></div>
        <div class="superficie nv-cifra"><div class="fila">${m.liga_pago ? pildora("Liga de pago lista", "ok") : pildora("Sin liga de pago", "alerta")}${m.costo_consulta ? pildora(`Consulta ${pesosMx(m.costo_consulta)}`, "gris") : ""}</div>
          <span class="l">${m.liga_pago ? "Se envía por WhatsApp desde cada cita." : esTitular() ? h`Agrégala en <a href="#ajustes-marca">Ajustes</a>: Mercado Pago, Stripe o PayPal.` : "El titular puede agregarla en Ajustes."}</span></div>
      </div>
      <div class="nv-rejilla g2">
        <section class="superficie pila"><h3>Citas próximas sin pago</h3>
          ${sinPago.length
            ? h`<div class="nv-lista">${sinPago.map((c) => h`<div class="nv-renglon"><span class="cuerpo"><span class="t">${c.datos.nombre}</span><span class="s">${fechaMedia(c.dia)} · ${c.datos.hora}${c.datos.costo ? ` · ${pesosMx(c.datos.costo)}` : ""}</span></span>
                <span class="acciones">${m.liga_pago && c.datos.costo ? botonWhatsApp(c.datos.telefono, mensaje("pago", contextoMensaje(c)), "Liga", "chico") : ""}
                <button class="boton secundario chico" data-accion="abrir-cita" data-id="${c.id}">Abrir</button></span></div>`)}</div>`
            : vacio("Todo al corriente", "No hay citas próximas pendientes de pago.")}
        </section>
        <section class="superficie pila"><h3>Consultas atendidas sin pago</h3>
          ${adeudos.length
            ? h`<div class="nv-lista">${adeudos.map((c) => h`<div class="nv-renglon"><span class="cuerpo"><span class="t">${c.datos.nombre}</span><span class="s">${fechaMedia(c.dia)} · ${pesosMx(c.datos.costo)}</span></span>
                <span class="acciones"><button class="boton coral chico" data-accion="cita-pago" data-id="${c.id}">Registrar pago</button></span></div>`)}</div>`
            : vacio("Sin adeudos", "Las consultas atendidas sin pago de los últimos dos meses aparecen aquí.")}
        </section>
      </div>
      <section class="superficie pila"><h3>Pagos recibidos</h3>
        ${pagadas.length
          ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>Paciente</th><th>Concepto</th><th>Monto</th><th>Método</th><th>Referencia</th></tr></thead><tbody>
              ${pagadas.map((c) => h`<tr><td>${fechaHora(c.datos.pago.fecha)}</td><td>${c.datos.nombre}</td><td>${c.datos.tipo ?? ""}</td><td>${pesosMx(c.datos.pago.monto)}</td><td>${c.datos.pago.metodo ?? ""}</td><td>${c.datos.pago.referencia ?? ""}</td></tr>`)}
            </tbody></table></div>`
          : vacio("Aún no hay pagos registrados.")}
        <p class="chico tenue">Cuando Mercado Pago, Stripe o PayPal te avisen de un pago, regístralo en la cita con su referencia. La facturación (CFDI) todavía no está en NUVORA.</p>
      </section>`),
  );
  abrirCitaPendiente();
}

// ---------------------------------------------------------------------------
// Normatividad
// ---------------------------------------------------------------------------

const NORMAS = [
  {
    clave: "NOM-004-SSA3-2012",
    titulo: "Del expediente clínico",
    fecha: "DOF 15 de octubre de 2012",
    url: "https://dof.gob.mx/nota_detalle_popup.php?codigo=5272787",
    aplica: "Un expediente por paciente; notas de evolución, ingreso, evolución hospitalaria, egreso, urgencias, interconsulta y defunción con nombre y cédula de quien las firma; hora puesta por el servidor; notas que no se borran, solo se anulan; consentimiento informado y resumen clínico.",
  },
  {
    clave: "NOM-024-SSA3-2012",
    titulo: "Sistemas de información de registro electrónico para la salud",
    fecha: "DOF 30 de noviembre de 2012",
    url: "https://dof.gob.mx/nota_detalle.php?codigo=5280847&fecha=30/11/2012",
    aplica: "Un usuario y una contraseña por persona, roles, bitácora de accesos y acciones, CURP sin autogenerar y cifrado del contenido clínico. NUVORA aún no cuenta con la certificación de la DGIS.",
  },
  {
    clave: "NOM-007-SSA2-2016",
    titulo: "Atención de la mujer durante el embarazo, parto y puerperio, y de la persona recién nacida",
    fecha: "DOF 7 de abril de 2016",
    url: "https://dof.gob.mx/nota_detalle.php?codigo=5432289&fecha=07/04/2016",
    aplica: "Nota de nacimiento con Apgar, Silverman-Andersen, somatometría y procedimientos; nota de egreso del recién nacido con tamices y vacunas.",
  },
  {
    clave: "NOM-031-SSA2-1999",
    titulo: "Para la atención a la salud del niño",
    fecha: "DOF 9 de febrero de 2001",
    url: "https://platiica.economia.gob.mx/normalizacion/nom-031-ssa2-1999/",
    aplica: "Control del niño sano: somatometría, curvas de crecimiento y vigilancia del esquema de vacunación.",
  },
  {
    clave: "PRONAM de Vacunación a lo largo de la vida",
    titulo: "Consejo de Salubridad General",
    fecha: "1.ª edición, 19 de marzo de 2025; actualización del 30 de julio de 2026",
    url: URL_ESQUEMA,
    aplica: "Esquema de la cartilla: dosis, edades y fecha programada de cada vacuna.",
  },
  {
    clave: "Prueba EDI",
    titulo: "Manual para la aplicación de la prueba Evaluación del Desarrollo Infantil",
    fecha: "Secretaría de Salud, 2013",
    url: "",
    aplica: "Grupos de edad, corrección por prematurez y calificación global por bloques. Los reactivos se aplican con el formato oficial.",
  },
  {
    clave: "Reglamento de Insumos para la Salud",
    titulo: "Artículo 29: datos de la receta",
    fecha: "Vigente",
    url: "",
    aplica: "La receta lleva nombre, domicilio, cédula profesional e institución del médico, fecha y firma, con tu marca.",
  },
  {
    clave: "LFPDPPP",
    titulo: "Ley Federal de Protección de Datos Personales en Posesión de los Particulares",
    fecha: "DOF 20 de marzo de 2025",
    url: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf",
    aplica: "Los datos de salud son sensibles: se cifran en tu navegador y solo tu consultorio tiene la llave. Entrega tu aviso de privacidad a cada familia.",
  },
];

function vistaNormatividad() {
  pintar(
    estado.raiz,
    marco(h`
      ${encabezado("Marco legal", "Normatividad", "Normas que NUVORA toma en cuenta y cómo se reflejan en tu expediente. El cumplimiento del expediente sigue siendo responsabilidad del médico.")}
      <section class="superficie pila">
        <div class="desborde"><table class="nv-norma"><thead><tr><th>Norma</th><th>Cómo se aplica</th></tr></thead><tbody>
          ${NORMAS.map((n) => h`<tr><td><strong>${n.clave}</strong><br><span class="chico">${n.titulo}</span><br><span class="chico tenue">${n.fecha}</span>
            ${n.url ? h`<br><a class="chico" href="${n.url}" target="_blank" rel="noopener noreferrer">Texto oficial</a>` : ""}</td><td>${n.aplica}</td></tr>`)}
        </tbody></table></div>
      </section>
      <div class="nv-rejilla g2">
        <section class="superficie pila"><h3>Conservación del expediente (NOM-004, 5.4)</h3>
          <p class="tenue">Al menos 5 años desde el último acto médico. Exporta tus expedientes cada mes desde Ajustes y guarda el archivo en un lugar seguro: quien lo tenga puede leerlo.</p></section>
        <section class="superficie pila"><h3>Revisa que estén vigentes</h3>
          <p class="tenue">Las normas cambian. Antes de una auditoría, confirma en el Diario Oficial de la Federación que no haya una versión más reciente.</p>
          <div><a class="boton secundario" href="https://dof.gob.mx/" target="_blank" rel="noopener noreferrer">Abrir el DOF</a></div></section>
      </div>`),
  );
}

// ---------------------------------------------------------------------------
// Ajustes
// ---------------------------------------------------------------------------

function pestanasAjustes(activa) {
  const lista = [
    ["ajustes-marca", "Marca, receta y cobros"],
    ["ajustes-usuarios", "Usuarios"],
    ["ajustes-cuenta", "Plan y pagos"],
    ["ajustes-bitacora", "Bitácora"],
    ["ajustes-respaldo", "Respaldo y recuperación"],
  ];
  return h`${encabezado("Configuración", "Ajustes")}<nav class="pestanas" aria-label="Ajustes">${lista.map(([r, t]) => h`<a href="#${r}" ${aria(r === activa)}>${t}</a>`)}</nav>`;
}

function vistaMarca() {
  const { consultorio } = estado.sesion;
  const m = { ...consultorio.marca };
  const receta = {
    medicamentos: [{ nombre: "Medicamento de muestra", presentacion: "suspensión 100 mg/5 ml", dosis: "5 ml", via: "oral", frecuencia: "cada 8 horas", duracion: "5 días" }],
    cie10: [{ c: "J069", d: "Infección aguda de las vías respiratorias superiores, no especificada" }],
    diagnostico: "Diagnóstico de muestra",
  };
  const pacienteMuestra = { nombre: "Paciente de muestra", edad: "2 años" };
  const documentoMuestra = { plantilla: "constancia", titulo: "Constancia de asistencia a consulta", campos: { fecha_consulta: hoyTexto(), hora_llegada: "10:00", hora_salida: "10:40", mostrar_dx: "No" }, cie10: [] };
  let muestra = "receta";
  const vistaPrevia = () => {
    const creado = new Date().toISOString();
    return muestra === "receta"
      ? hojaReceta({ marca: m, consultorio: consultorio.nombre, paciente: pacienteMuestra, receta, creado })
      : hojaDocumento({ marca: m, consultorio: consultorio.nombre, paciente: pacienteMuestra, documento: documentoMuestra, creado, contenido: contenidoDocumento(documentoMuestra, { paciente: pacienteMuestra, creado }) });
  };
  const opciones = (campo, actualValor) => Object.entries(OPCIONES_MARCA[campo]).map(([v, t]) => h`<option value="${v}" ${v === actualValor ? crudo("selected") : ""}>${t}</option>`);
  const selectorFuente = (campo, defecto) =>
    Object.entries(FUENTES).map(([v, f]) => h`<option value="${v}" style="font-family:${f.pila}" ${v === (m[campo] || defecto) ? crudo("selected") : ""}>${f.nombre}</option>`);
  const imagen = (campo, etiqueta, ayuda) => h`<div class="campo-imagen pila-chica">
      <label class="campo">${etiqueta}<input id="marca-${campo}" type="file" accept="image/png,image/jpeg,image/webp" data-imagen="${campo}"></label>
      <div class="fila"><img class="miniatura" data-miniatura="${campo}" alt="" ${m[campo] ? crudo(`src="${m[campo]}"`) : crudo("hidden")}>
      <button class="boton discreto" type="button" data-quitar-imagen="${campo}" ${m[campo] ? "" : crudo("hidden")}>Quitar</button></div>
      ${ayuda ? h`<span class="tenue chico">${ayuda}</span>` : ""}
    </div>`;

  pintar(
    estado.raiz,
    marco(h`${pestanasAjustes("ajustes-marca")}
      <div class="marca-disposicion">
      <form id="f-marca" class="superficie pila">
        <label class="campo">Nombre del consultorio<input id="marca-nombre" name="nombre" required value="${consultorio.nombre}"></label>

        <fieldset><legend>Colores</legend><div class="rejilla">
          <label class="campo">Color principal (también el de tu barra lateral)<input id="marca-color" name="color_primario" type="color" value="${m.color_primario || "#2066B3"}"></label>
          <label class="campo">Color de acento (líneas y detalles)<input id="marca-acento" name="color_acento" type="color" value="${m.color_acento || m.color_primario || "#E57C58"}"></label>
        </div>
        <div class="fila paletas" role="group" aria-label="Combinaciones sugeridas">
          ${[["#2066B3", "#E57C58", "Azul y coral"], ["#2B6CB0", "#14B8A6", "Azul y turquesa"], ["#0F766E", "#84CC16", "Verde salud"], ["#7C3AED", "#EC4899", "Violeta y rosa"], ["#B91C1C", "#F59E0B", "Rojo y ámbar"], ["#1F2937", "#6B7280", "Grafito"], ["#0E7490", "#F97316", "Petróleo y naranja"]].map(
            ([a, b, t]) => h`<button type="button" class="paleta" data-paleta="${a},${b}" title="${t}" aria-label="${t}"><i style="background:${a}"></i><i style="background:${b}"></i></button>`,
          )}
        </div></fieldset>

        <fieldset><legend>Tipografía de tus hojas</legend><div class="rejilla">
          <label class="campo">Letra de títulos y nombre<select id="marca-fuente-titulos" name="fuente_titulos">${selectorFuente("fuente_titulos", "montserrat")}</select></label>
          <label class="campo">Letra del texto<select id="marca-fuente-texto" name="fuente_texto">${selectorFuente("fuente_texto", "inter")}</select></label>
        </div><p class="tenue chico">Se usan en tus recetas y documentos.</p></fieldset>

        <fieldset><legend>Logos y firma</legend><div class="rejilla">
          ${imagen("logo", "Logo principal (PNG o JPG)", "También aparece en tu barra lateral.")}
          <label class="campo">Posición del logo principal<select id="marca-logo-posicion" name="logo_posicion">${opciones("logo_posicion", m.logo_posicion)}</select></label>
          <label class="campo">Tamaño de los logos<select id="marca-logo-tamano" name="logo_tamano">${opciones("logo_tamano", m.logo_tamano)}</select></label>
          ${imagen("logo2", "Segundo logo: hospital, universidad o certificación", "")}
          <label class="campo">Posición del segundo logo<select id="marca-logo2-posicion" name="logo2_posicion">${opciones("logo2_posicion", m.logo2_posicion)}</select></label>
          <label class="campo">Marca de agua al centro de la hoja<select id="marca-agua" name="marca_agua">${opciones("marca_agua", m.marca_agua)}</select></label>
          ${imagen("firma", "Firma escaneada (opcional)", "Usa fondo blanco o transparente. Aparece sobre la línea de firma.")}
        </div></fieldset>

        <fieldset><legend>Diseño de la hoja</legend><div class="rejilla">
          <label class="campo">Estilo del encabezado<select id="marca-encabezado" name="encabezado_estilo">${opciones("encabezado_estilo", m.encabezado_estilo)}</select></label>
          <label class="campo">Alineación de tus datos<select id="marca-alineacion" name="texto_alineacion">${opciones("texto_alineacion", m.texto_alineacion)}</select></label>
          <label class="campo">Tamaño de papel<select id="marca-papel" name="papel">${opciones("papel", m.papel)}</select></label>
          <label class="campo">Diagnóstico en la receta<select id="marca-receta-dx" name="receta_diagnostico">${opciones("receta_diagnostico", m.receta_diagnostico)}</select></label>
        </div></fieldset>

        <fieldset><legend>Datos que aparecen en tus hojas</legend><div class="rejilla">
          <label class="campo">Nombre del médico<input id="marca-medico" name="medico_nombre" value="${m.medico_nombre ?? ""}"></label>
          <label class="campo">Especialidad<input id="marca-especialidad" name="especialidad" value="${m.especialidad ?? ""}"></label>
          <label class="campo">Cédulas profesionales<input id="marca-cedulas" name="cedulas" value="${m.cedulas ?? ""}"></label>
          <label class="campo">Institución o universidad<input id="marca-institucion" name="institucion" value="${m.institucion ?? ""}"></label>
          <label class="campo">Domicilio del consultorio<input id="marca-domicilio" name="domicilio" value="${m.domicilio ?? ""}"></label>
          <label class="campo">Teléfono<input id="marca-telefono" name="telefono" value="${m.telefono ?? ""}"></label>
          <label class="campo">Correo<input id="marca-correo" name="correo" type="email" value="${m.correo ?? ""}"></label>
          <label class="campo">Sitio web o redes<input id="marca-sitio" name="sitio_web" value="${m.sitio_web ?? ""}"></label>
          <label class="campo">Horario de atención<input id="marca-horario" name="horario" value="${m.horario ?? ""}"></label>
          <label class="campo" style="grid-column:1/-1">Pie de página<input id="marca-pie" name="pie_receta" value="${m.pie_receta ?? ""}"></label>
        </div></fieldset>

        <fieldset><legend>Agenda y cobros</legend><div class="rejilla">
          <label class="campo">Costo de la consulta (MXN)<input id="marca-costo" name="costo_consulta" type="number" min="0" step="1" value="${m.costo_consulta ?? ""}"></label>
          <label class="campo">Liga de pago (Mercado Pago, Stripe o PayPal)<input id="marca-liga" name="liga_pago" type="url" placeholder="https://" value="${m.liga_pago ?? ""}"></label>
          <label class="campo">WhatsApp del consultorio<input id="marca-whatsapp" name="whatsapp" type="tel" value="${m.whatsapp ?? ""}"></label>
        </div><p class="tenue chico">El costo se propone en cada cita nueva. La liga se envía por WhatsApp con el mensaje de pago; nunca vemos datos de tarjeta.</p></fieldset>
        <p class="error" data-error role="alert"></p>
        <p class="exito" data-exito role="status"></p>
        <div class="fila"><button class="boton" type="submit">Guardar cambios</button></div>
      </form>
      <section class="pila vista-previa-marca">
        <div class="fila-entre"><h2>Así se verán tus hojas</h2>
          <div class="fila" role="group" aria-label="Elegir muestra">
            <button type="button" class="boton secundario chico" data-muestra="receta" aria-pressed="true">Receta</button>
            <button type="button" class="boton secundario chico" data-muestra="documento" aria-pressed="false">Documento</button>
          </div>
        </div>
        <div id="vista-previa">${vistaPrevia()}</div>
      </section>
      </div>`),
  );

  const zona = estado.raiz.querySelector("#vista-previa");
  const formulario = estado.raiz.querySelector("#f-marca");
  const errorZona = formulario.querySelector("[data-error]");
  const refrescar = () => {
    Object.assign(m, datosDeFormulario(formulario));
    pintar(zona, vistaPrevia());
  };
  formulario.addEventListener("input", refrescar);
  formulario.addEventListener("change", refrescar);
  formulario.querySelectorAll("[data-paleta]").forEach((b) =>
    b.addEventListener("click", () => {
      const [a, c] = b.dataset.paleta.split(",");
      formulario.querySelector("#marca-color").value = a.toLowerCase();
      formulario.querySelector("#marca-acento").value = c.toLowerCase();
      refrescar();
    }),
  );
  estado.raiz.querySelectorAll("[data-muestra]").forEach((b) =>
    b.addEventListener("click", () => {
      muestra = b.dataset.muestra;
      estado.raiz.querySelectorAll("[data-muestra]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pintar(zona, vistaPrevia());
    }),
  );
  formulario.querySelectorAll("[data-imagen]").forEach((entrada) =>
    entrada.addEventListener("change", async (e) => {
      const campo = entrada.dataset.imagen;
      const archivo = e.target.files[0];
      if (!archivo) return;
      try {
        m[campo] = await reducirImagen(archivo, campo === "firma" ? 420 : 480);
        errorZona.textContent = "";
        const mini = formulario.querySelector(`[data-miniatura="${campo}"]`);
        mini.src = m[campo];
        mini.hidden = false;
        formulario.querySelector(`[data-quitar-imagen="${campo}"]`).hidden = false;
        pintar(zona, vistaPrevia());
      } catch (error) {
        errorZona.textContent = error.message;
      }
    }),
  );
  formulario.querySelectorAll("[data-quitar-imagen]").forEach((b) =>
    b.addEventListener("click", () => {
      const campo = b.dataset.quitarImagen;
      m[campo] = null;
      b.hidden = true;
      formulario.querySelector(`[data-miniatura="${campo}"]`).hidden = true;
      formulario.querySelector(`[data-imagen="${campo}"]`).value = "";
      pintar(zona, vistaPrevia());
    }),
  );
  alEnviar("#f-marca", async (valores) => {
    const { nombre, ...resto } = valores;
    const { consultorio: actualizado } = await api("PUT", "/api/consultorio", {
      nombre,
      marca: { ...m, ...resto, logo: m.logo ?? null, logo2: m.logo2 ?? null, firma: m.firma ?? null },
    });
    estado.sesion.consultorio = actualizado;
    aplicarMarca();
    renderizar();
  });
}

async function vistaUsuarios() {
  const { usuarios } = await api("GET", "/api/usuarios");
  const { limites } = estado.sesion.consultorio;
  const activos = usuarios.filter((u) => !u.desactivado_en);
  const medicos = activos.filter((u) => u.rol !== "asistente").length;
  const asistentes = activos.filter((u) => u.rol === "asistente").length;
  const hayCupo = medicos < limites.medicos || asistentes < limites.asistentes;
  pintar(
    estado.raiz,
    marco(h`${pestanasAjustes("ajustes-usuarios")}
      <p class="tenue">Tu plan incluye ${limites.medicos} ${limites.medicos === 1 ? "médico" : "médicos"} y ${limites.asistentes} ${limites.asistentes === 1 ? "asistente" : "asistentes"}. Usas ${medicos} y ${asistentes}.</p>
      <div class="superficie desborde"><table>
        <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th></th></tr></thead>
        <tbody>${usuarios.map(
          (u) => h`<tr>
            <td>${u.nombre}${u.desactivado_en ? h` <span class="insignia alerta">Desactivado</span>` : ""}</td>
            <td>${u.email}</td><td>${ROLES[u.rol]}</td><td>${fechaHora(u.ultimo_acceso) || "Nunca"}</td>
            <td>${u.rol === "titular" ? "" : h`<div class="fila">
              ${u.desactivado_en ? "" : h`<button class="boton discreto chico" data-accion="restablecer" data-id="${u.id}" data-nombre="${u.nombre}">Restablecer contraseña</button>`}
              <button class="boton discreto chico" data-accion="${u.desactivado_en ? "reactivar" : "desactivar"}" data-id="${u.id}">${u.desactivado_en ? "Reactivar" : "Desactivar"}</button>
            </div>`}</td>
          </tr>`,
        )}</tbody>
      </table></div>
      <div id="zona-temporal"></div>
      ${hayCupo && puedeEscribir()
        ? h`<form id="f-usuario" class="superficie pila">
            <h2>Agregar usuario</h2>
            <div class="rejilla">
              <label class="campo">Nombre<input id="usuario-nombre" name="nombre" required></label>
              <label class="campo">Correo<input id="usuario-correo" name="email" type="email" required></label>
              <label class="campo">Rol<select id="usuario-rol" name="rol">
                ${medicos < limites.medicos ? h`<option value="medico">Médico</option>` : ""}
                ${asistentes < limites.asistentes ? h`<option value="asistente">Asistente</option>` : ""}
              </select></label>
              <label class="campo">Cédula profesional<input id="usuario-cedula" name="cedula"></label>
            </div>
            <p class="error" data-error role="alert"></p>
            <div><button class="boton" type="submit">Crear usuario</button></div>
          </form>`
        : h`<p class="tenue">Para agregar más usuarios, cambia de plan en <a href="#ajustes-cuenta">Plan y pagos</a>.</p>`}`),
  );
  alEnviar("#f-usuario", async (valores) => {
    const temporal = contrasenaTemporal();
    const material = await materialUsuario(temporal);
    await api("POST", "/api/usuarios", { ...valores, ...material });
    await vistaUsuarios();
    mostrarTemporal(valores.nombre, temporal);
  });
}

async function materialUsuario(contrasena) {
  const sal = cripto.nuevaSal();
  const derivadas = await cripto.derivarDeContrasena(contrasena, sal);
  return { kdf_sal: sal, kdf_iter: cripto.ITERACIONES, auth_key: derivadas.authKey, tk_envuelta: await cripto.envolverLlave(estado.tk, derivadas.llaveEnvoltura) };
}

function mostrarTemporal(nombre, temporal) {
  pintar(
    estado.raiz.querySelector("#zona-temporal"),
    h`<div class="aviso pila-chica"><strong>Contraseña temporal de ${nombre}:</strong><span class="codigo-recuperacion" id="contrasena-temporal">${temporal}</span><span>Entrégasela en persona. Solo se muestra esta vez y pedirá cambiarla al entrar.</span></div>`,
  );
}

const ETIQUETAS_METODO = {
  card: "Tarjeta",
  credit: "Tarjeta de crédito",
  debit: "Tarjeta de débito",
  cash: "Efectivo",
  cash_payment: "Efectivo",
  bank_transfer: "SPEI",
  spei: "SPEI",
  // Mercado Pago
  credit_card: "Tarjeta de crédito (Mercado Pago)",
  debit_card: "Tarjeta de débito (Mercado Pago)",
  prepaid_card: "Tarjeta prepagada (Mercado Pago)",
  ticket: "Efectivo (Mercado Pago)",
  atm: "Efectivo (Mercado Pago)",
  account_money: "Saldo de Mercado Pago",
};

async function vistaCuenta() {
  const { consultorio, pagos } = await api("GET", "/api/cuenta");
  estado.sesion.consultorio = consultorio;
  const { planes, pasarelas } = await api("GET", "/api/config");
  pintar(
    estado.raiz,
    marco(h`${pestanasAjustes("ajustes-cuenta")}
      <div class="superficie pila">
        <div class="fila-entre"><h2>Plan ${consultorio.plan_nombre}, ${consultorio.ciclo}</h2><span class="insignia ${consultorio.puede_escribir ? "ok" : "alerta"}">${ESTADOS[consultorio.estado]}</span></div>
        <p>${consultorio.en_prueba ? h`Prueba gratis hasta el <strong>${fecha(consultorio.pagado_hasta)}</strong>. Para seguir después, contrata tu plan aquí abajo.` : h`Pagado hasta el <strong>${fecha(consultorio.pagado_hasta)}</strong>.`} Renovación ${consultorio.renovacion === "automatica" ? "automática con tarjeta" : "manual"}.</p>
      </div>
      <form id="f-renovar" class="superficie pila">
        <h2>Renovar o cambiar de plan</h2>
        <div class="rejilla">
          <label class="campo">Plan<select id="renovar-plan" name="plan">${Object.entries(planes).map(([id, p]) => h`<option value="${id}" ${id === consultorio.plan ? crudo("selected") : ""}>${p.nombre}, ${p.medicos} ${p.medicos === 1 ? "médico" : "médicos"}</option>`)}</select></label>
          <label class="campo">Periodo<select id="renovar-ciclo" name="ciclo">
            <option value="mensual" ${consultorio.ciclo === "mensual" ? crudo("selected") : ""}>Mensual</option>
            <option value="anual" ${consultorio.ciclo === "anual" ? crudo("selected") : ""}>Anual, dos meses gratis</option>
          </select></label>
        </div>
        <label class="campo" hidden>Método de pago<select id="renovar-pasarela" name="pasarela"></select></label>
        <label class="fila chico"><input id="renovar-recurrente" name="recurrente" type="checkbox"> Cobrar automáticamente con mi tarjeta cada periodo</label>
        <p class="error" data-error role="alert"></p>
        <div><button class="boton" type="submit">Ir a pagar</button></div>
      </form>
      <div class="superficie pila"><h2>Pagos</h2>
        ${pagos.length
          ? h`<div class="desborde"><table><thead><tr><th>Fecha</th><th>Monto</th><th>Método</th><th>Cubre hasta</th><th>Factura</th></tr></thead><tbody>
              ${pagos.map((p) => h`<tr><td>${fecha(p.pagado_en)}</td><td>${pesos(p.monto_centavos)}</td><td>${ETIQUETAS_METODO[p.metodo] ?? p.metodo ?? ""}</td><td>${fecha(p.periodo_hasta)}</td><td>${p.cfdi_estado === "emitido" ? "Emitida" : "En proceso"}</td></tr>`)}
            </tbody></table></div>`
          : vacio("Aún no hay pagos registrados.")}
      </div>`),
  );
  prepararPasarelas(estado.raiz.querySelector("#renovar-pasarela"), estado.raiz.querySelector("#renovar-recurrente"), pasarelas);
  alEnviar("#f-renovar", async (valores) => {
    const { url } = await api("POST", "/api/cuenta/renovar", { plan: valores.plan, ciclo: valores.ciclo, recurrente: valores.recurrente === "on", pasarela: valores.pasarela || undefined });
    if (esDemo()) throw new Error("En esta demostración no se realizan cobros.");
    location.href = url;
  });
}

async function vistaBitacora() {
  const { internos, soporte } = await api("GET", "/api/bitacora");
  pintar(
    estado.raiz,
    marco(h`${pestanasAjustes("ajustes-bitacora")}
      <section class="superficie pila">
        <h2>Accesos del equipo de soporte</h2>
        <p class="tenue">Soporte solo puede ver el nombre del paciente, la fecha y hora de su última consulta y de su última receta. Cada vez que lo hace queda aquí, con su motivo.</p>
        ${soporte.length
          ? h`<div class="desborde"><table><thead><tr><th>Fecha y hora</th><th>Agente</th><th>Motivo</th></tr></thead><tbody>
              ${soporte.map((s) => h`<tr><td>${fechaHora(s.en)}</td><td>${s.soporte_nombre}</td><td>${s.motivo}</td></tr>`)}
            </tbody></table></div>`
          : h`<p>Soporte no ha consultado tu consultorio.</p>`}
      </section>
      <section class="superficie pila">
        <h2>Actividad del consultorio</h2>
        <div class="desborde"><table><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Acción</th></tr></thead><tbody>
          ${internos.map((b) => h`<tr><td>${fechaHora(b.en)}</td><td>${b.usuario ?? "Sistema"}</td><td>${ACCIONES[b.accion] ?? b.accion}</td></tr>`)}
        </tbody></table></div>
      </section>`),
  );
}

function vistaRespaldo() {
  pintar(
    estado.raiz,
    marco(h`${pestanasAjustes("ajustes-respaldo")}
      <section class="superficie pila">
        <h2>Exportar todos los expedientes</h2>
        <p>Descarga un archivo con todos tus pacientes, notas, signos, vacunas, pruebas y citas, ya descifrados. Guárdalo en un lugar seguro: quien lo tenga puede leerlo.</p>
        <p class="tenue chico">Te recomendamos hacerlo cada mes. Debes conservar tus expedientes al menos cinco años desde el último acto médico.</p>
        ${esDemo() ? h`<p class="aviso">La descarga no está disponible en esta demostración.</p>` : h`<div><button class="boton" data-accion="exportar-todo">${icono("descargar")}Descargar respaldo</button></div>`}
        <p class="exito" id="estado-respaldo" role="status"></p>
      </section>
      <section class="superficie pila">
        <h2>Código de recuperación</h2>
        <p>Si perdiste tu código o crees que alguien más lo vio, genera uno nuevo. El anterior dejará de servir.</p>
        <div><button class="boton secundario" data-accion="renovar-codigo">Generar código nuevo</button></div>
        <div id="zona-codigo"></div>
      </section>`),
  );
}

async function exportar(pacientes, conAgenda = false) {
  const salida = { generado: new Date().toISOString(), consultorio: estado.sesion.consultorio.nombre, pacientes: [] };
  for (const p of pacientes) {
    const registros = await cargarRegistros(p.id);
    salida.pacientes.push({
      id: p.id,
      datos: p.datos,
      registros: registros.map((r) => ({ id: r.id, tipo: r.tipo, fecha: r.creado_en, anulado: r.anulado_en, sello: r.sello, contenido: r.datos })),
    });
  }
  if (conAgenda && tieneModulo("agenda")) {
    const hoy = hoyTexto();
    const citas = [];
    // La agenda se pide por tramos de un año: cinco años hacia atrás y uno hacia adelante.
    for (let i = -5; i <= 0; i++) {
      const desde = sumarDias(hoy, i * 365 - 1);
      const hasta = sumarDias(hoy, (i + 1) * 365 - 1);
      citas.push(...(await cargarCitas(desde, hasta)));
    }
    const unicas = new Map(citas.map((c) => [c.id, c]));
    salida.agenda = [...unicas.values()].map((c) => ({ id: c.id, dia: c.dia, contenido: c.datos }));
  }
  return JSON.stringify(salida, null, 2);
}

// ---------------------------------------------------------------------------
// Acciones
// ---------------------------------------------------------------------------

const acciones = {
  async salir() {
    await api("POST", "/api/auth/salir", {}).catch(() => {});
    limpiarLlave();
    estado.sesion = null;
    navegar("entrar");
  },
  bloquear() {
    limpiarLlave();
    renderizar();
  },
  "abrir-menu": () => estado.raiz.querySelector("#nv-app")?.classList.add("menu-abierto"),
  "cerrar-menu": () => estado.raiz.querySelector("#nv-app")?.classList.remove("menu-abierto"),
  "cerrar-ventana": () => cerrarVentana(),
  "ver-receta": (b) => mostrarReceta(b.dataset.id),
  "ver-documento": (b) => mostrarDocumento(b.dataset.id),
  "imprimir-edi": (b) => mostrarEdi(b.dataset.id),
  "imprimir-cartilla": () => imprimirCartilla(),
  "cerrar-hoja": () => pintar(estado.raiz.querySelector("#zona-hoja"), ""),
  imprimir: () => window.print(),
  "enlace-familia": (b) => dialogoFamilia(b.dataset.id),
  "cerrar-dialogo": () => estado.raiz.querySelector("#dialogo-familia")?.close(),
  async "copiar-enlace"(boton) {
    const campo = estado.raiz.querySelector("#familia-enlace");
    try {
      await navigator.clipboard.writeText(campo.value);
      boton.textContent = "Copiado";
    } catch {
      campo.select();
    }
  },
  async anular(boton) {
    if (boton.dataset.confirmar !== "1") {
      boton.dataset.confirmar = "1";
      boton.textContent = "Confirmar: seguirá visible, marcada como anulada";
      return;
    }
    await api("POST", `/api/registros/${boton.dataset.id}/anular`, {});
    renderizar();
  },
  "registrar-vacuna": (b) => dialogoVacuna(b.dataset.vacuna, b.dataset.dosis),
  "otra-vacuna": () => dialogoVacuna(null, 1),
  "ingresar-paciente": () => dialogoIngreso(),
  egresar: (b) => dialogoEgreso(b.dataset.id),
  "registrar-nacimiento": () => dialogoNacimiento(),
  "ir-dia": (b) => {
    estado.agendaDia = b.dataset.dia;
    navegar(`agenda/${b.dataset.dia}`);
  },
  "nueva-cita": async (b) => {
    await dialogoCita(null, { dia: b.dataset.dia || estado.agendaDia || hoyTexto(), hora: b.dataset.hora });
  },
  "abrir-cita": (b) => detalleCita(b.dataset.id),
  "cita-editar": async (b) => dialogoCita(citaPorId(b.dataset.id)),
  "cita-pago": (b) => dialogoPago(b.dataset.id),
  async "cita-estado"(b) {
    const cita = citaPorId(b.dataset.id);
    const guardada = await guardarCita({ ...cita, datos: { ...cita.datos, estado: b.dataset.estado } }, false);
    avisar(`Cita marcada como ${ESTADOS_CITA[b.dataset.estado].texto.toLowerCase()}`);
    estado.abrirCita = guardada.id;
    await renderizar();
  },
  async "cita-eliminar"(b) {
    if (b.dataset.confirmar !== "1") {
      b.dataset.confirmar = "1";
      b.textContent = "Confirmar: quitar de la agenda";
      return;
    }
    await api("DELETE", `/api/citas/${b.dataset.id}`);
    estado.citas.delete(b.dataset.id);
    cerrarVentana();
    avisar("Cita eliminada");
    renderizar();
  },
  "cita-ics": (b) => {
    const cita = citaPorId(b.dataset.id);
    if (esDemo()) return avisar("En la demostración no se descargan archivos.");
    descargar(`cita-${cita.dia}.ics`, archivoCalendario({ ...cita.datos, id: cita.id, dia: cita.dia }, estado.sesion.consultorio.nombre), "text/calendar");
  },
  "cita-expediente": (b) => {
    const cita = citaPorId(b.dataset.id);
    const partes = String(cita.datos.nombre ?? "").trim().split(/\s+/);
    const datos = { nombres: partes.length > 2 ? partes.slice(0, -2).join(" ") : partes[0] ?? "", apellido1: partes.length > 2 ? partes.at(-2) : partes[1] ?? "", apellido2: partes.length > 2 ? partes.at(-1) : "", tutor: cita.datos.tutor, telefono: cita.datos.telefono };
    estado.prefillFicha = { datos, cita };
    cerrarVentana();
    navegar("ficha/nueva");
  },
  async "marcar-seguimiento"(b) {
    const cita = estado.citas.get(b.dataset.id);
    if (!cita || cita.datos.seguimiento || esDemo()) return;
    await guardarCita({ ...cita, datos: { ...cita.datos, seguimiento: new Date().toISOString() } }, false).catch(() => {});
  },
  async "exportar-paciente"(boton) {
    const paciente = await pacientePorId(boton.dataset.id);
    if (esDemo()) return;
    descargar(`expediente-${paciente.id}.json`, await exportar([paciente]));
  },
  async "exportar-todo"() {
    const zona = estado.raiz.querySelector("#estado-respaldo");
    zona.textContent = "Preparando tu respaldo…";
    const pacientes = await cargarPacientes(true);
    descargar(`respaldo-nuvora-${hoyTexto()}.json`, await exportar(pacientes, true));
    zona.textContent = `Listo: ${pacientes.length} expedientes.`;
  },
  async "renovar-codigo"() {
    const codigo = cripto.nuevoCodigoRecuperacion();
    const rec = await cripto.derivarDeCodigo(codigo);
    await api("PUT", "/api/recuperacion", { rec_auth: rec.recAuth, tk_envuelta_rec: await cripto.envolverLlave(estado.tk, rec.llaveEnvoltura) });
    pintar(estado.raiz.querySelector("#zona-codigo"), h`<div class="pila-chica"><div class="codigo-recuperacion">${codigo}</div><p class="chico">Guárdalo ahora. No volverá a mostrarse.</p></div>`);
  },
  async restablecer(boton) {
    const temporal = contrasenaTemporal();
    await api("PATCH", `/api/usuarios/${boton.dataset.id}`, await materialUsuario(temporal));
    mostrarTemporal(boton.dataset.nombre, temporal);
  },
  async desactivar(boton) {
    await api("PATCH", `/api/usuarios/${boton.dataset.id}`, { desactivar: true });
    renderizar();
  },
  async reactivar(boton) {
    await api("PATCH", `/api/usuarios/${boton.dataset.id}`, { activar: true });
    renderizar();
  },
};

function mostrarError(mensaje) {
  const abierta = estado.raiz.querySelector("#nv-ventana[open]");
  const contenedor = abierta ?? estado.raiz.querySelector(".nv-principal") ?? estado.raiz;
  contenedor.querySelector("[data-aviso-error]")?.remove();
  const aviso = document.createElement("p");
  aviso.className = "aviso";
  aviso.setAttribute("role", "alert");
  aviso.dataset.avisoError = "1";
  aviso.textContent = mensaje;
  contenedor.prepend(aviso);
  aviso.scrollIntoView({ block: "center" });
}

export async function iniciarApp(raiz) {
  estado.raiz = raiz;
  raiz.classList.add("nv");
  raiz.addEventListener("click", async (evento) => {
    const enlace = evento.target.closest("a[href]");
    if (enlace) estado.raiz.querySelector("#nv-app")?.classList.remove("menu-abierto");
    if (esDemo() && enlace) {
      const destino = enlace.getAttribute("href");
      if (destino.startsWith("#")) {
        evento.preventDefault();
        cerrarVentana();
        navegar(destino.slice(1));
        return;
      }
      if (destino.startsWith("https://wa.me")) {
        evento.preventDefault();
        avisar("En la demostración no se abre WhatsApp: el mensaje ya está listo para enviarse.");
        return;
      }
    }
    if (enlace && enlace.getAttribute("href")?.startsWith("#") && enlace.closest("#nv-ventana")) cerrarVentana();
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;
    const accion = acciones[boton.dataset.accion];
    if (!accion) return;
    const anterior = boton.disabled;
    if (boton.tagName === "BUTTON") boton.disabled = true;
    try {
      await accion(boton);
    } catch (error) {
      mostrarError(error.message);
    } finally {
      if (boton.isConnected && boton.tagName === "BUTTON") boton.disabled = anterior;
    }
  });
  if (!esDemo()) window.addEventListener("hashchange", renderizar);
  const { soporte_llave_publica } = await api("GET", "/api/config");
  estado.publica = soporte_llave_publica;
  await renderizar();
}

/** Solo para la demostración: entra sin pantalla de acceso, con datos ficticios. */
export async function entrarDemo(sesion, tk, ruta = "inicio") {
  estado.sesion = sesion;
  await adoptarLlave(tk);
  estado.ruta = ruta;
}

export const refrescarDemo = (ruta) => navegar(ruta ?? estado.ruta);
