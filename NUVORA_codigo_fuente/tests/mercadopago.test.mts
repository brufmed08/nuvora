import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { firmaMercadoPago } from "../src/servidor/pagos/mercadopago.mts";
import { crearEntorno, instalarSoporte, type Entorno } from "./base.mts";

const SECRETO = "secreto-webhook-mp";

function cabecerasFirmadas(dataId: string, secreto = SECRETO) {
  const ts = String(Date.now());
  const requestId = "req-123";
  return { "x-signature": `ts=${ts},v1=${firmaMercadoPago(secreto, dataId, requestId, ts)}`, "x-request-id": requestId };
}

/** Mercado Pago falsa: preferencias y pagos con la forma documentada. */
function mercadoPagoFalso() {
  const llamadas: { url: string; init: RequestInit }[] = [];
  const preferencias = new Map<string, any>();
  const pagos = new Map<string, any>();
  const falsa: typeof fetch = async (entrada, init) => {
    const url = String(entrada);
    llamadas.push({ url, init: init ?? {} });
    if (init?.method === "POST" && url.endsWith("/checkout/preferences")) {
      const cuerpo = JSON.parse(String(init.body));
      const id = `pref_${preferencias.size + 1}`;
      preferencias.set(id, { id, ...cuerpo, init_point: `https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=${id}` });
      return new Response(JSON.stringify(preferencias.get(id)), { status: 201 });
    }
    const coincide = /\/v1\/payments\/([^/]+)$/.exec(url);
    if (coincide && pagos.has(coincide[1])) return new Response(JSON.stringify(pagos.get(coincide[1])), { status: 200 });
    return new Response(JSON.stringify({ message: "not_found" }), { status: 404 });
  };
  return { falsa, llamadas, preferencias, pagos };
}

describe("integración con Mercado Pago (con servidor falso)", () => {
  let e: Entorno;
  const mp = mercadoPagoFalso();

  before(async () => {
    e = await crearEntorno(
      {
        PAGOS_MODO: "conekta",
        VENTAS_ABIERTAS: "si",
        CONEKTA_LLAVE_PRIVADA: "key_prueba",
        CONEKTA_LLAVE_WEBHOOK: "llave",
        MERCADOPAGO_ACCESS_TOKEN: "APP_USR-prueba",
        MERCADOPAGO_SECRETO_WEBHOOK: SECRETO,
      },
      { fetch: mp.falsa },
    );
    await instalarSoporte(e);
  });
  after(async () => {
    await e.cerrar();
  });

  test("la configuración ofrece Conekta y Mercado Pago", async () => {
    const r = await e.llamar("GET", "/api/config");
    assert.deepEqual(
      r.datos.pasarelas.map((p: any) => [p.id, p.recurrente]),
      [
        ["conekta", true],
        ["mercadopago", false],
      ],
    );
  });

  test("crea una preferencia de Checkout Pro con el monto y la referencia de la solicitud", async () => {
    const r = await e.llamar("POST", "/api/checkout", { pasarela: "mercadopago", plan: "profesional", ciclo: "mensual", email: "mp@ejemplo.test", nombre_consultorio: "Consultorio MP", nombre_medico: "Dra. MP", acepto_terminos: true });
    assert.equal(r.estado, 201);
    assert.match(r.datos.url, /^https:\/\/www\.mercadopago\.com\.mx\//);
    const llamada = mp.llamadas.at(-1)!;
    const cuerpo = JSON.parse(String(llamada.init.body));
    assert.equal((llamada.init.headers as any).authorization, "Bearer APP_USR-prueba");
    assert.equal(cuerpo.items[0].unit_price, 549);
    assert.equal(cuerpo.items[0].currency_id, "MXN");
    assert.ok(cuerpo.back_urls.success.includes("/pago-exitoso.html#"));
    const solicitud = await e.pool.query(`SELECT id, proveedor, proveedor_orden FROM solicitudes WHERE email = 'mp@ejemplo.test'`);
    assert.equal(solicitud.rows[0].proveedor, "mercadopago");
    assert.equal(solicitud.rows[0].proveedor_orden, solicitud.rows[0].id);
    assert.equal(cuerpo.external_reference, solicitud.rows[0].id);
  });

  test("no acepta cobro automático ni una pasarela desconocida", async () => {
    const base = { plan: "esencial", ciclo: "mensual", email: "otro@ejemplo.test", nombre_consultorio: "X", nombre_medico: "Y", acepto_terminos: true };
    assert.equal((await e.llamar("POST", "/api/checkout", { ...base, pasarela: "mercadopago", recurrente: true })).estado, 400);
    assert.equal((await e.llamar("POST", "/api/checkout", { ...base, pasarela: "paypal" })).estado, 400);
  });

  test("rechaza avisos sin firma o firmados con otro secreto", async () => {
    const cuerpo = JSON.stringify({ type: "payment", action: "payment.updated", data: { id: "9001" } });
    assert.equal((await e.llamar("POST", "/api/webhooks/mercadopago", cuerpo)).estado, 401);
    assert.equal((await e.llamar("POST", "/api/webhooks/mercadopago", cuerpo, undefined, cabecerasFirmadas("9001", "otro"))).estado, 401);
  });

  test("un pago pendiente no activa; al aprobarse activa una sola vez", async () => {
    const solicitudId = (await e.pool.query(`SELECT id FROM solicitudes WHERE email = 'mp@ejemplo.test'`)).rows[0].id;
    mp.pagos.set("9001", { id: 9001, status: "pending", transaction_amount: 549, currency_id: "MXN", payment_type_id: "ticket", external_reference: solicitudId });
    const cuerpo = JSON.stringify({ type: "payment", action: "payment.created", data: { id: "9001" } });
    let r = await e.llamar("POST", "/api/webhooks/mercadopago", cuerpo, undefined, cabecerasFirmadas("9001"));
    assert.equal(r.estado, 200);
    assert.equal(r.datos.resultado, "ignorado");

    mp.pagos.get("9001").status = "approved";
    const actualizado = JSON.stringify({ type: "payment", action: "payment.updated", data: { id: "9001" } });
    r = await e.llamar("POST", "/api/webhooks/mercadopago", actualizado, undefined, cabecerasFirmadas("9001"));
    assert.equal(r.datos.resultado, "activada");
    assert.ok(e.correos.some((c) => c.para === "mp@ejemplo.test" && c.texto.includes("#activar/")));
    const pago = await e.pool.query(`SELECT proveedor, metodo, monto_centavos FROM pagos WHERE proveedor = 'mercadopago'`);
    assert.equal(pago.rowCount, 1);
    assert.equal(pago.rows[0].metodo, "ticket");
    assert.equal(pago.rows[0].monto_centavos, 54900);

    r = await e.llamar("POST", "/api/webhooks/mercadopago", actualizado, undefined, cabecerasFirmadas("9001"));
    assert.equal(r.datos.resultado, "duplicado");
  });

  test("un monto distinto al solicitado no activa", async () => {
    await e.llamar("POST", "/api/checkout", { pasarela: "mercadopago", plan: "esencial", ciclo: "mensual", email: "barato@ejemplo.test", nombre_consultorio: "B", nombre_medico: "B", acepto_terminos: true });
    const solicitudId = (await e.pool.query(`SELECT id FROM solicitudes WHERE email = 'barato@ejemplo.test'`)).rows[0].id;
    mp.pagos.set("9002", { id: 9002, status: "approved", transaction_amount: 1, currency_id: "MXN", external_reference: solicitudId });
    const cuerpo = JSON.stringify({ type: "payment", action: "payment.updated", data: { id: "9002" } });
    const r = await e.llamar("POST", "/api/webhooks/mercadopago", cuerpo, undefined, cabecerasFirmadas("9002"));
    assert.equal(r.estado, 500);
    assert.equal((await e.pool.query(`SELECT 1 FROM consultorios WHERE contacto_email = 'barato@ejemplo.test'`)).rowCount, 0);
  });
});

describe("cuenta maestra del dueño", () => {
  let e: Entorno;
  before(async () => {
    e = await crearEntorno();
  });
  after(async () => {
    await e.cerrar();
  });

  test("informa el correo del dueño y que aún no hay cuenta", async () => {
    const r = await e.llamar("GET", "/api/soporte/instalacion");
    assert.deepEqual(r.datos, { instalado: false, correo_dueno: "soporte@sigilo.test" });
  });

  test("no se puede crear con otro correo", async () => {
    await assert.rejects(instalarSoporte(e, "intruso@ejemplo.test").then((r) => {
      if (r.estado !== 201) throw new Error(String(r.estado));
    }), /403/);
  });

  test("con el correo del dueño se crea como administrador y pide cambiar la primera contraseña", async () => {
    const r = await instalarSoporte(e);
    assert.equal(r.estado, 201);
    const { rows } = await e.pool.query(`SELECT rol, debe_cambiar FROM soporte_usuarios`);
    assert.deepEqual(rows, [{ rol: "administrador", debe_cambiar: true }]);
    assert.equal((await e.llamar("GET", "/api/soporte/instalacion")).datos.instalado, true);
  });

  test("sin DUENO_EMAIL, el dueño es brufmed@gmail.com", async () => {
    const otro = await crearEntorno({ DUENO_EMAIL: "" });
    assert.equal((await otro.llamar("GET", "/api/soporte/instalacion")).datos.correo_dueno, "brufmed@gmail.com");
    await otro.cerrar();
  });
});
