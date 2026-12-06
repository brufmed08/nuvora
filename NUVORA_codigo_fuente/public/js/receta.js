// Hojas imprimibles con la marca de cada consultorio: receta y documentos médicos.
// Las usan el expediente, los ajustes (vista previa) y el enlace para la familia.
import { crudo, fecha, h } from "./util.js";

// Tipografías disponibles. Todas se sirven desde nuestro dominio (licencia OFL) o son del sistema.
export const FUENTES = {
  inter: { nombre: "Inter (moderna)", pila: "Inter, Arial, sans-serif" },
  montserrat: { nombre: "Montserrat (geométrica)", pila: "Montserrat, Arial, sans-serif" },
  roboto: { nombre: "Roboto (neutra)", pila: "Roboto, Arial, sans-serif" },
  open_sans: { nombre: "Open Sans (amable)", pila: '"Open Sans", Arial, sans-serif' },
  nunito: { nombre: "Nunito (redondeada)", pila: "Nunito, Arial, sans-serif" },
  fredoka: { nombre: "Fredoka (redondeada, para títulos)", pila: "Fredoka, Nunito, Arial, sans-serif" },
  lora: { nombre: "Lora (serif elegante)", pila: "Lora, Georgia, serif" },
  merriweather: { nombre: "Merriweather (serif clásica)", pila: "Merriweather, Georgia, serif" },
  playfair: { nombre: "Playfair Display (serif de títulos)", pila: '"Playfair Display", Georgia, serif' },
  source_serif: { nombre: "Source Serif (serif sobria)", pila: '"Source Serif 4", Georgia, serif' },
  georgia: { nombre: "Georgia (del sistema)", pila: 'Georgia, "Times New Roman", serif' },
  arial: { nombre: "Arial (del sistema)", pila: "Arial, Helvetica, sans-serif" },
  times: { nombre: "Times New Roman (del sistema)", pila: '"Times New Roman", Times, serif' },
};

export const OPCIONES_MARCA = {
  logo_posicion: { izquierda: "Arriba a la izquierda", centro: "Arriba al centro", derecha: "Arriba a la derecha", pie: "En el pie de página", oculto: "No mostrar" },
  logo2_posicion: { derecha: "Arriba a la derecha", izquierda: "Arriba a la izquierda", pie: "En el pie de página", oculto: "No mostrar" },
  logo_tamano: { chico: "Chico", mediano: "Mediano", grande: "Grande" },
  marca_agua: { no: "Sin marca de agua", logo: "Logo principal", logo2: "Segundo logo" },
  encabezado_estilo: { linea: "Línea de color", banda: "Banda de color", doble: "Doble línea", sencillo: "Sin adornos" },
  texto_alineacion: { izquierda: "Izquierda", centro: "Centro", derecha: "Derecha" },
  papel: { carta: "Carta (21.6 × 27.9 cm)", media_carta: "Media carta (21.6 × 14 cm)", a5: "A5 (14.8 × 21 cm)", a4: "A4 (21 × 29.7 cm)" },
  receta_diagnostico: { completo: "Código CIE-10 y nombre", codigo: "Solo el código CIE-10", no: "No imprimir el diagnóstico" },
};

const TAMANO_LOGO = { chico: 48, mediano: 76, grande: 110 };
const PAGINA = { carta: "letter", media_carta: "8.5in 5.5in", a5: "A5", a4: "A4" };

const colorSeguro = (valor, defecto = "#447DC0") => (/^#[0-9a-f]{6}$/i.test(valor ?? "") ? valor : defecto);
const opcion = (m, campo) => (Object.hasOwn(OPCIONES_MARCA[campo], m[campo] ?? "") ? m[campo] : Object.keys(OPCIONES_MARCA[campo])[0]);
export const pilaFuente = (id, defecto = "inter") => (FUENTES[id] ?? FUENTES[defecto]).pila;
const codigoCie = (c) => (c && c.length > 3 ? `${c.slice(0, 3)}.${c.slice(3)}` : c ?? "");

/** Marco común: encabezado con logos e identidad, cuerpo, firma y pie. */
function hojaConMarca({ marca, consultorio, autor = {}, cuerpo, titulo }) {
  const m = marca ?? {};
  const color = colorSeguro(m.color_primario);
  const acento = colorSeguro(m.color_acento, color);
  const posLogo = m.logo ? opcion(m, "logo_posicion") : "oculto";
  const posLogo2 = m.logo2 ? opcion(m, "logo2_posicion") : "oculto";
  const alto = TAMANO_LOGO[opcion(m, "logo_tamano")];
  const estilo = opcion(m, "encabezado_estilo");
  const papel = opcion(m, "papel");
  const alinear = opcion(m, "texto_alineacion");
  const agua = opcion(m, "marca_agua");
  const imagenAgua = agua === "logo" ? m.logo : agua === "logo2" ? m.logo2 : null;
  const medico = m.medico_nombre || autor.autor_nombre || consultorio;
  const cedula = m.cedulas || autor.autor_cedula;

  const logo = (src, clase) => h`<img class="${clase}" src="${src}" alt="" style="max-height:${crudo(String(alto))}px">`;
  const izquierda = [posLogo === "izquierda" ? logo(m.logo, "hoja-logo") : "", posLogo2 === "izquierda" ? logo(m.logo2, "hoja-logo") : ""];
  const derecha = [posLogo2 === "derecha" ? logo(m.logo2, "hoja-logo") : "", posLogo === "derecha" ? logo(m.logo, "hoja-logo") : ""];
  const pie = [posLogo === "pie" ? logo(m.logo, "hoja-logo-pie") : "", posLogo2 === "pie" ? logo(m.logo2, "hoja-logo-pie") : ""];
  const datosPie = [m.domicilio, m.telefono, m.correo, m.sitio_web, m.horario].filter(Boolean).join(" · ");

  const estilos = [
    `--color-receta:${color}`,
    `--acento-receta:${acento}`,
    `--letra-hoja:${pilaFuente(m.fuente_texto)}`,
    `--titulos-hoja:${pilaFuente(m.fuente_titulos, m.fuente_texto || "montserrat")}`,
  ].join(";"); // Se escapa al pintar: las comillas de las tipografías quedan como &quot; y el navegador las lee bien.

  return h`<article class="hoja estilo-${estilo} papel-${papel}" style="${estilos}">
    <style>@media print { @page { size: ${crudo(PAGINA[papel])}; margin: ${crudo(papel === "media_carta" ? "8mm" : "12mm")}; } }</style>
    ${imagenAgua ? h`<img class="hoja-agua" src="${imagenAgua}" alt="">` : ""}
    <header class="hoja-encabezado">
      <div class="hoja-lado">${izquierda}</div>
      <div class="hoja-identidad alinear-${alinear}">
        ${posLogo === "centro" ? logo(m.logo, "hoja-logo") : ""}
        <h3>${medico}</h3>
        ${m.especialidad ? h`<span>${m.especialidad}</span>` : ""}
        ${cedula ? h`<span class="chico">Cédula profesional: ${cedula}</span>` : ""}
        ${m.institucion ? h`<span class="chico">${m.institucion}</span>` : ""}
      </div>
      <div class="hoja-lado derecha">${derecha}</div>
    </header>
    ${titulo ? h`<h2 class="hoja-titulo">${titulo}</h2>` : ""}
    ${cuerpo}
    <div class="hoja-firma"><div>
      ${m.firma ? h`<img class="hoja-firma-img" src="${m.firma}" alt="">` : ""}
      <span class="hoja-firma-linea">${medico}${cedula ? h`<br><span class="chico">Cédula ${cedula}</span>` : ""}</span>
    </div></div>
    <footer class="hoja-pie">
      ${pie.some(Boolean) ? h`<div class="hoja-pie-logos">${pie}</div>` : ""}
      ${datosPie ? h`<div>${datosPie}</div>` : ""}
      ${m.pie_receta ? h`<div>${m.pie_receta}</div>` : ""}
    </footer>
  </article>`;
}

function diagnosticoImpreso(m, receta) {
  const modo = opcion(m ?? {}, "receta_diagnostico");
  if (modo === "no") return "";
  const cie = receta.cie10 ?? [];
  if (cie.length) {
    return modo === "codigo" ? cie.map((x) => codigoCie(x.c)).join(", ") : cie.map((x) => `${codigoCie(x.c)} ${x.d}`).join("; ");
  }
  return modo === "codigo" ? "" : receta.diagnostico;
}

function datosPaciente(d, creado, extra = []) {
  return h`<div class="hoja-datos">
    <span><strong>Paciente:</strong> ${d.nombre}</span>
    ${d.edad ? h`<span><strong>Edad:</strong> ${d.edad}</span>` : ""}
    ${extra}
    <span><strong>Fecha:</strong> ${fecha(creado)}</span>
  </div>`;
}

export function hojaReceta({ marca, consultorio, paciente, receta, creado }) {
  const d = paciente ?? {};
  const diagnostico = diagnosticoImpreso(marca, receta);
  const cuerpo = h`${datosPaciente(d, creado, [receta.peso ? h`<span><strong>Peso:</strong> ${receta.peso} kg</span>` : "", receta.talla ? h`<span><strong>Talla:</strong> ${receta.talla} cm</span>` : ""])}
    ${d.alergias ? h`<div class="chico"><strong>Alergias:</strong> ${d.alergias}</div>` : ""}
    ${diagnostico ? h`<div class="chico"><strong>Diagnóstico:</strong> ${diagnostico}</div>` : ""}
    <div class="hoja-rp">Rx</div>
    <ol>
      ${(receta.medicamentos ?? []).map(
        (x) => h`<li><strong>${x.nombre}</strong>${x.presentacion ? h` ${x.presentacion}` : ""}<br>
          ${[x.dosis, x.via, x.frecuencia, x.duracion].filter(Boolean).join(", ")}
          ${x.indicaciones ? h`<br><span class="chico">${x.indicaciones}</span>` : ""}</li>`,
      )}
    </ol>
    ${receta.indicaciones ? h`<div class="chico"><strong>Indicaciones generales:</strong> ${receta.indicaciones}</div>` : ""}
    ${receta.proxima_cita ? h`<div class="chico"><strong>Próxima cita:</strong> ${fecha(`${receta.proxima_cita}T12:00:00`)}</div>` : ""}`;
  return hojaConMarca({ marca, consultorio, autor: receta, cuerpo });
}

/** Documento médico: el cuerpo ya viene armado por la plantilla (lista de párrafos y pares). */
export function hojaDocumento({ marca, consultorio, paciente, documento, creado, contenido }) {
  const d = paciente ?? {};
  const cuerpo = h`${datosPaciente(d, creado)}<div class="hoja-documento">${contenido}</div>`;
  return hojaConMarca({ marca, consultorio, autor: documento, cuerpo, titulo: documento.titulo });
}
