// Ayudas clínicas del expediente: buscador CIE-10, guías por diagnóstico y catálogo de medicamentos.
// Todo corre en el navegador: el diagnóstico nunca se envía a terceros para buscarlo.
import { guiasPara } from "./datos/guias.js";
import { DURACIONES, FRECUENCIAS, MEDICAMENTOS, VIAS, buscarMedicamento } from "./datos/medicamentos.js";
import { h, pintar } from "./util.js";

const norma = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Código con punto, como se escribe en México: J450 → J45.0 */
export const codigoCie = (c) => (c && c.length > 3 ? `${c.slice(0, 3)}.${c.slice(3)}` : c ?? "");
export const textoCie = (lista = []) => lista.map((x) => `${codigoCie(x.c)} ${x.d}`).join("; ");

let catalogo = null;
async function cargarCie() {
  if (catalogo) return catalogo;
  const { default: texto } = await import("./datos/cie10.js");
  catalogo = texto.split("\n").map((linea) => {
    const [c, d] = linea.split("\t");
    return { c, d, n: norma(`${c} ${d}`) };
  });
  return catalogo;
}

export async function buscarCie(consulta, limite = 40) {
  const lista = await cargarCie();
  const q = norma(consulta).trim();
  if (q.length < 2) return [];
  const comoCodigo = q.replace(/[.\s]/g, "").toUpperCase();
  if (/^[a-z]\d/i.test(comoCodigo)) {
    return lista.filter((x) => x.c.startsWith(comoCodigo)).slice(0, limite);
  }
  const palabras = q.split(/\s+/).filter(Boolean);
  const encontrados = lista.filter((x) => palabras.every((p) => x.n.includes(p)));
  const inicio = norma(q);
  encontrados.sort((a, b) => {
    const pa = norma(a.d).startsWith(inicio) ? 0 : 1;
    const pb = norma(b.d).startsWith(inicio) ? 0 : 1;
    return pa - pb || a.c.length - b.c.length || a.c.localeCompare(b.c);
  });
  return encontrados.slice(0, limite);
}

/**
 * Selector de diagnósticos CIE-10. Devuelve un objeto con valor() para leer la lista elegida.
 * alCambiar recibe la lista cada vez que cambia (para refrescar las guías).
 */
export function selectorCie(contenedor, { inicial = [], alCambiar = () => {}, prefijo = "cie" } = {}) {
  const elegidos = [...inicial];
  pintar(
    contenedor,
    h`<div class="cie pila-chica">
      <label class="campo">Diagnóstico CIE-10 (busca por nombre o código)
        <input id="${prefijo}-buscar" class="cie-buscar" type="search" autocomplete="off" placeholder="Ej. asma, faringitis, J45, E11.9" role="combobox" aria-expanded="false" aria-controls="${prefijo}-resultados">
      </label>
      <ul class="cie-resultados" id="${prefijo}-resultados" role="listbox" hidden></ul>
      <ul class="cie-elegidos" aria-label="Diagnósticos elegidos"></ul>
    </div>`,
  );
  const entrada = contenedor.querySelector(".cie-buscar");
  const resultados = contenedor.querySelector(".cie-resultados");
  const zonaElegidos = contenedor.querySelector(".cie-elegidos");
  let actuales = [];
  let activo = -1;
  let turno = 0;

  const pintarElegidos = () => {
    pintar(
      zonaElegidos,
      elegidos.map(
        (x, i) => h`<li class="cie-ficha"><span><strong>${codigoCie(x.c)}</strong> ${x.d}</span>
          <button type="button" class="boton discreto" data-quitar-cie="${i}" aria-label="Quitar ${x.d}">Quitar</button></li>`,
      ),
    );
    alCambiar([...elegidos]);
  };
  const cerrar = () => {
    resultados.hidden = true;
    entrada.setAttribute("aria-expanded", "false");
    activo = -1;
  };
  const pintarResultados = () => {
    if (!actuales.length) {
      pintar(resultados, entrada.value.trim().length >= 2 ? h`<li class="tenue">Sin coincidencias. Prueba con otra palabra o con el código.</li>` : "");
    } else {
      pintar(
        resultados,
        actuales.map(
          (x, i) => h`<li role="option" id="${prefijo}-op-${i}" data-elegir-cie="${i}" aria-selected="${i === activo ? "true" : "false"}"><strong>${codigoCie(x.c)}</strong> ${x.d}</li>`,
        ),
      );
    }
    resultados.hidden = !entrada.value.trim();
    entrada.setAttribute("aria-expanded", String(!resultados.hidden));
  };
  const elegir = (i) => {
    const x = actuales[i];
    if (!x) return;
    if (!elegidos.some((e) => e.c === x.c)) elegidos.push({ c: x.c, d: x.d });
    entrada.value = "";
    actuales = [];
    cerrar();
    pintarElegidos();
    entrada.focus();
  };

  entrada.addEventListener("input", async () => {
    const mio = ++turno;
    const lista = await buscarCie(entrada.value);
    if (mio !== turno) return;
    actuales = lista;
    activo = -1;
    pintarResultados();
  });
  entrada.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!actuales.length) return;
      e.preventDefault();
      activo = (activo + (e.key === "ArrowDown" ? 1 : -1) + actuales.length) % actuales.length;
      pintarResultados();
      resultados.querySelector(`[data-elegir-cie="${activo}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      if (actuales.length) {
        e.preventDefault();
        elegir(activo >= 0 ? activo : 0);
      }
    } else if (e.key === "Escape") {
      cerrar();
    }
  });
  resultados.addEventListener("mousedown", (e) => {
    const op = e.target.closest("[data-elegir-cie]");
    if (op) {
      e.preventDefault();
      elegir(Number(op.dataset.elegirCie));
    }
  });
  zonaElegidos.addEventListener("click", (e) => {
    const b = e.target.closest("[data-quitar-cie]");
    if (!b) return;
    elegidos.splice(Number(b.dataset.quitarCie), 1);
    pintarElegidos();
  });
  entrada.addEventListener("blur", () => setTimeout(cerrar, 150));
  pintarElegidos();
  // Carga el catálogo en segundo plano para que la primera búsqueda sea inmediata.
  cargarCie();
  return { valor: () => [...elegidos] };
}

/** Panel de guías de práctica clínica para los diagnósticos elegidos. */
export function panelGuias(diagnosticos = []) {
  if (!diagnosticos.length) return "";
  const grupos = guiasPara(diagnosticos);
  return h`<section class="guias pila-chica" aria-label="Guías de práctica clínica">
    <h3>Guías de práctica clínica sugeridas</h3>
    ${grupos.map(
      (g) => h`<details class="guia">
        <summary><strong>${codigoCie(g.codigo)}</strong> ${g.descripcion} <span class="tenue">· ${g.tema}</span></summary>
        <ul>${g.guias.map((x) => h`<li><a href="${x.url}" target="_blank" rel="noopener noreferrer">${x.titulo}</a> <span class="tenue chico">${x.organismo}</span></li>`)}</ul>
      </details>`,
    )}
    <p class="tenue chico">Enlaces de consulta a la versión vigente de cada organismo y búsquedas que siempre traen lo más reciente. Verifica la vigencia y aplica tu juicio clínico. Solo se envía el nombre del diagnóstico, nunca datos del paciente.</p>
  </section>`;
}

// ---------------------------------------------------------------------------
// Medicamentos
// ---------------------------------------------------------------------------

/** Listas de sugerencias que comparten todas las filas de la receta. Se insertan una vez por pantalla. */
export function listasReceta() {
  return h`<datalist id="catalogo-medicamentos">${MEDICAMENTOS.map((m) => h`<option value="${m.nombre}">${m.grupo}</option>`)}</datalist>
    <datalist id="lista-vias">${VIAS.map((v) => h`<option value="${v}"></option>`)}</datalist>
    <datalist id="lista-frecuencias">${FRECUENCIAS.map((v) => h`<option value="${v}"></option>`)}</datalist>
    <datalist id="lista-duraciones">${DURACIONES.map((v) => h`<option value="${v}"></option>`)}</datalist>`;
}

/** Al elegir un medicamento del catálogo, ofrece sus presentaciones y llena la vía si estaba vacía. */
export function conectarFilaMedicamento(fila, i) {
  const nombre = fila.querySelector('[name="med_nombre"]');
  const presentacion = fila.querySelector('[name="med_presentacion"]');
  const via = fila.querySelector('[name="med_via"]');
  const grupo = fila.querySelector("[data-grupo]");
  const lista = document.createElement("datalist");
  lista.id = `presentaciones-${i}`;
  fila.appendChild(lista);
  presentacion.setAttribute("list", lista.id);
  const actualizar = () => {
    const m = buscarMedicamento(nombre.value);
    lista.replaceChildren(
      ...(m?.presentaciones ?? []).map((p) => {
        const o = document.createElement("option");
        o.value = p;
        return o;
      }),
    );
    if (grupo) grupo.textContent = m ? m.grupo : "";
    if (m && !via.value) via.value = m.via;
    if (m && !presentacion.value && m.presentaciones.length === 1) presentacion.value = m.presentaciones[0];
  };
  nombre.addEventListener("change", actualizar);
  nombre.addEventListener("input", actualizar);
}

export const totalMedicamentos = MEDICAMENTOS.length;
