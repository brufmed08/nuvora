import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { crearConsultorio, crearEntorno, cripto, instalarSoporte, type Consultorio, type Entorno } from "./base.mts";

describe("agenda cifrada", () => {
  let e: Entorno;
  let a: Consultorio;
  let b: Consultorio;
  let esencial: Consultorio;
  const SECRETO = "Cita-de-Mariana-Quintero-secreta";

  async function cita(co: Consultorio, dia: string, contenido: Record<string, unknown>, id = cripto.nuevoId()) {
    return e.llamar(
      "POST",
      "/api/citas",
      { id, dia, cifrado: await cripto.cifrarJson(co.llave, contenido, cripto.contexto(co.consultorioId, "cita", id)) },
      co.cookie,
    );
  }

  before(async () => {
    e = await crearEntorno();
    const soporte = await instalarSoporte(e);
    a = await crearConsultorio(e, soporte.publica, "agenda.a@ejemplo.test", "contrasena-larga-a-1", { nombre: "Agenda A" });
    b = await crearConsultorio(e, soporte.publica, "agenda.b@ejemplo.test", "contrasena-larga-b-1", { nombre: "Agenda B" });
    esencial = await crearConsultorio(e, soporte.publica, "agenda.c@ejemplo.test", "contrasena-larga-c-1", { nombre: "Agenda C", plan: "esencial" });
  });

  after(async () => {
    await e.cerrar();
  });

  test("todos los planes incluyen la agenda", async () => {
    const r = await e.llamar("GET", "/api/sesion", undefined, esencial.cookie);
    assert.ok(r.datos.consultorio.modulos.includes("agenda"));
    assert.ok(!r.datos.consultorio.modulos.includes("pediatria"));
    const p = await e.llamar("GET", "/api/sesion", undefined, a.cookie);
    for (const m of ["agenda", "pediatria", "hospital", "crecimiento"]) assert.ok(p.datos.consultorio.modulos.includes(m), m);
  });

  test("la cita se guarda cifrada y solo el día queda en claro", async () => {
    const r = await cita(a, "2026-12-14", { paciente: SECRETO, hora: "10:30", tipo: "Control" });
    assert.equal(r.estado, 201);
    assert.equal(r.datos.cita.dia, "2026-12-14");
    const { rows } = await e.pool.query(`SELECT dia::text AS dia, cifrado FROM citas WHERE id = $1`, [r.datos.cita.id]);
    assert.equal(rows[0].dia, "2026-12-14");
    assert.ok(!rows[0].cifrado.includes("Mariana"));
    assert.ok(!rows[0].cifrado.includes("10:30"));
    const leida = await cripto.descifrarJson(a.llave, rows[0].cifrado, cripto.contexto(a.consultorioId, "cita", r.datos.cita.id));
    assert.equal(leida.paciente, SECRETO);
  });

  test("se listan por rango de días y se respetan los límites", async () => {
    await cita(a, "2026-12-15", { paciente: "Otro" });
    await cita(a, "2027-01-20", { paciente: "Lejano" });
    const semana = await e.llamar("GET", "/api/citas?desde=2026-12-14&hasta=2026-12-20", undefined, a.cookie);
    assert.equal(semana.estado, 200);
    assert.deepEqual(semana.datos.citas.map((c: any) => c.dia), ["2026-12-14", "2026-12-15"]);
    const invertido = await e.llamar("GET", "/api/citas?desde=2026-12-20&hasta=2026-12-14", undefined, a.cookie);
    assert.equal(invertido.estado, 400);
    const enorme = await e.llamar("GET", "/api/citas?desde=2020-01-01&hasta=2026-12-31", undefined, a.cookie);
    assert.equal(enorme.estado, 400);
    const malFormada = await e.llamar("GET", "/api/citas?desde=2026-02-30&hasta=2026-03-01", undefined, a.cookie);
    assert.equal(malFormada.estado, 400);
  });

  test("se puede mover, y eliminar solo la marca como eliminada", async () => {
    const id = cripto.nuevoId();
    await cita(a, "2026-12-16", { paciente: "Para mover" }, id);
    const nuevo = await cripto.cifrarJson(a.llave, { paciente: "Para mover", hora: "12:00" }, cripto.contexto(a.consultorioId, "cita", id));
    const mover = await e.llamar("PUT", `/api/citas/${id}`, { dia: "2026-12-17", cifrado: nuevo }, a.cookie);
    assert.equal(mover.estado, 200);
    assert.equal(mover.datos.cita.dia, "2026-12-17");
    const quitar = await e.llamar("DELETE", `/api/citas/${id}`, undefined, a.cookie);
    assert.equal(quitar.estado, 200);
    const otraVez = await e.llamar("DELETE", `/api/citas/${id}`, undefined, a.cookie);
    assert.equal(otraVez.estado, 404);
    const { rows } = await e.pool.query(`SELECT eliminado_en FROM citas WHERE id = $1`, [id]);
    assert.ok(rows[0].eliminado_en, "la fila sigue ahí, marcada");
    const lista = await e.llamar("GET", "/api/citas?desde=2026-12-14&hasta=2026-12-20", undefined, a.cookie);
    assert.ok(!lista.datos.citas.some((c: any) => c.id === id));
    const bitacora = await e.llamar("GET", "/api/bitacora", undefined, a.cookie);
    const acciones = bitacora.datos.internos.map((x: any) => x.accion);
    for (const accion of ["cita_creada", "cita_actualizada", "cita_eliminada"]) assert.ok(acciones.includes(accion), accion);
  });

  test("otro consultorio no ve ni toca la agenda", async () => {
    const r = await cita(a, "2026-12-18", { paciente: "Privada" });
    const id = r.datos.cita.id;
    const lista = await e.llamar("GET", "/api/citas?desde=2026-12-01&hasta=2026-12-31", undefined, b.cookie);
    assert.equal(lista.datos.citas.length, 0);
    const intento = await e.llamar("PUT", `/api/citas/${id}`, { dia: "2026-12-19", cifrado: "v1.AAAA.BBBB" }, b.cookie);
    assert.equal(intento.estado, 404);
    const borrar = await e.llamar("DELETE", `/api/citas/${id}`, undefined, b.cookie);
    assert.equal(borrar.estado, 404);
    const sinSesion = await e.llamar("GET", "/api/citas?desde=2026-12-01&hasta=2026-12-31");
    assert.equal(sinSesion.estado, 401);
  });

  test("RLS aísla la agenda y soporte no tiene ningún permiso sobre ella", async () => {
    const c = await e.pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SET LOCAL ROLE sigilo_clinico");
      await c.query(`SELECT set_config('sigilo.consultorio', $1, true)`, [b.consultorioId]);
      assert.equal((await c.query(`SELECT * FROM citas`)).rowCount, 0);
      await assert.rejects(c.query(`DELETE FROM citas`), /permission denied/);
      await c.query("ROLLBACK");
    } finally {
      c.release();
    }
    for (const sql of [`SELECT * FROM citas`, `SELECT dia FROM citas`, `UPDATE citas SET dia = now()`]) {
      const s = await e.pool.connect();
      try {
        await s.query("BEGIN");
        await s.query("SET LOCAL ROLE sigilo_soporte");
        await s.query(`SELECT set_config('sigilo.consultorio_soporte', $1, true)`, [a.consultorioId]);
        await assert.rejects(s.query(sql), /permission denied/, sql);
      } finally {
        await s.query("ROLLBACK").catch(() => {});
        s.release();
      }
    }
  });

  test("con el plan vencido la agenda queda en solo lectura", async () => {
    e.fijarReloj(new Date(Date.now() + 120 * 86400000));
    try {
      const p = await e.llamar("POST", "/api/auth/parametros", { email: a.correo });
      const d = await cripto.derivarDeContrasena(a.contrasena, p.datos.kdf_sal, p.datos.kdf_iter);
      const s = await e.llamar("POST", "/api/auth/entrar", { email: a.correo, auth_key: d.authKey });
      assert.equal(s.datos.consultorio.estado, "solo_lectura");
      const r = await cita({ ...a, cookie: s.cookie! }, "2027-04-01", { paciente: "Tarde" });
      assert.equal(r.estado, 402);
      const lista = await e.llamar("GET", "/api/citas?desde=2026-12-01&hasta=2026-12-31", undefined, s.cookie);
      assert.equal(lista.estado, 200);
      assert.ok(lista.datos.citas.length >= 1, "sigue pudiendo consultar su agenda");
    } finally {
      e.fijarReloj(null);
    }
  });

  test("la marca acepta costo de consulta, liga de pago y WhatsApp, y rechaza ligas inseguras", async () => {
    const bien = await e.llamar("PUT", "/api/consultorio", { nombre: "Agenda A", marca: { costo_consulta: "900", liga_pago: "https://mpago.la/abc123", whatsapp: "667 816 8832", fuente_titulos: "fredoka" } }, a.cookie);
    assert.equal(bien.estado, 200);
    assert.equal(bien.datos.consultorio.marca.costo_consulta, 900);
    assert.equal(bien.datos.consultorio.marca.liga_pago, "https://mpago.la/abc123");
    assert.equal(bien.datos.consultorio.marca.fuente_titulos, "fredoka");
    const http = await e.llamar("PUT", "/api/consultorio", { nombre: "Agenda A", marca: { liga_pago: "http://pago.test/x" } }, a.cookie);
    assert.equal(http.estado, 400);
    const script = await e.llamar("PUT", "/api/consultorio", { nombre: "Agenda A", marca: { liga_pago: "javascript:alert(1)" } }, a.cookie);
    assert.equal(script.estado, 400);
    const negativo = await e.llamar("PUT", "/api/consultorio", { nombre: "Agenda A", marca: { costo_consulta: -5 } }, a.cookie);
    assert.equal(negativo.estado, 400);
  });
});
