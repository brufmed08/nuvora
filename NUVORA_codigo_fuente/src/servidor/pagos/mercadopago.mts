// Integración con Mercado Pago: Checkout Pro (página de pago hospedada) y webhooks firmados.
// Referencias: mercadopago.com.mx/developers/es/docs/checkout-pro y /docs/your-integrations/notifications/webhooks.
//
// Mercado Pago manda el aviso con el número de PAGO, no de la preferencia. Por eso la orden se identifica
// con el id de la solicitud (external_reference): así el pago confirmado se liga a lo que se pidió.
// Solo admite pago único. El cobro automático cada periodo sigue siendo con Conekta.
import { createHmac, timingSafeEqual } from "node:crypto";
import { FirmaInvalida, type DatosCobro, type EventoPago, type OrdenConsultada, type ProveedorPago } from "./proveedor.mts";

const API = "https://api.mercadopago.com";

export interface ConfiguracionMercadoPago {
  tokenAcceso: string;
  secretoWebhook: string;
  fetch: typeof fetch;
}

/** Firma del aviso, como la calcula Mercado Pago: HMAC-SHA256 en hexadecimal sobre la plantilla documentada. */
export function firmaMercadoPago(secreto: string, dataId: string, idSolicitud: string | null, ts: string): string {
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let plantilla = `id:${id};`;
  if (idSolicitud) plantilla += `request-id:${idSolicitud};`;
  plantilla += `ts:${ts};`;
  return createHmac("sha256", secreto).update(plantilla).digest("hex");
}

export function crearMercadoPago(config: ConfiguracionMercadoPago): ProveedorPago {
  const llamar = async (metodo: string, ruta: string, cuerpo?: unknown, idempotencia?: string) => {
    const cabeceras: Record<string, string> = {
      authorization: `Bearer ${config.tokenAcceso}`,
      "content-type": "application/json",
    };
    if (idempotencia) cabeceras["x-idempotency-key"] = idempotencia;
    const respuesta = await config.fetch(`${API}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const datos = (await respuesta.json().catch(() => ({}))) as Record<string, any>;
    if (!respuesta.ok) {
      const detalle = datos?.message ?? datos?.error ?? `HTTP ${respuesta.status}`;
      throw new Error(`Mercado Pago rechazó la solicitud: ${detalle}`);
    }
    return datos;
  };

  return {
    nombre: "mercadopago",
    admiteRecurrente: false,

    async crearCobro(datos: DatosCobro) {
      if (datos.recurrente) throw new Error("Mercado Pago solo admite pago único en NUVORA.");
      const preferencia = await llamar(
        "POST",
        "/checkout/preferences",
        {
          items: [
            {
              id: `${datos.plan}-${datos.ciclo}`,
              title: datos.concepto.slice(0, 120),
              quantity: 1,
              currency_id: "MXN",
              unit_price: datos.montoCentavos / 100,
            },
          ],
          payer: { name: datos.cliente.nombre, email: datos.cliente.email },
          external_reference: datos.solicitudId,
          metadata: { solicitud_id: datos.solicitudId },
          back_urls: { success: datos.urlExito, pending: datos.urlExito, failure: datos.urlFallo },
          auto_return: "approved",
          statement_descriptor: "NUVORA",
        },
        datos.solicitudId,
      );
      const url = preferencia?.init_point;
      if (!preferencia?.id || !url) throw new Error("Mercado Pago no devolvió la página de pago.");
      return { ordenId: datos.solicitudId, url: String(url) };
    },

    leerEvento(cuerpo: string, cabeceras: Headers): EventoPago {
      const firma = cabeceras.get("x-signature") ?? "";
      const partes = Object.fromEntries(
        firma.split(",").map((p) => {
          const [clave, ...valor] = p.split("=");
          return [clave.trim(), valor.join("=").trim()];
        }),
      );
      if (!partes.ts || !partes.v1) throw new FirmaInvalida("Aviso sin firma.");
      let evento: Record<string, any>;
      try {
        evento = JSON.parse(cuerpo);
      } catch {
        throw new FirmaInvalida("Aviso ilegible.");
      }
      const dataId = String(evento?.data?.id ?? "");
      if (!dataId) throw new FirmaInvalida("Aviso sin identificador.");
      const esperada = Buffer.from(firmaMercadoPago(config.secretoWebhook, dataId, cabeceras.get("x-request-id"), partes.ts));
      const recibida = Buffer.from(String(partes.v1).toLowerCase());
      if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) {
        throw new FirmaInvalida("La firma del aviso no es válida.");
      }
      const tipo = String(evento.type ?? evento.topic ?? "");
      if (tipo !== "payment") return { id: String(evento.id ?? `${tipo}:${dataId}`), tipo: "ignorado" };
      // Un mismo pago genera varios avisos (creado, actualizado). Se registra una sola vez, cuando ya está aprobado.
      return { id: `pago:${dataId}`, tipo: "pago_confirmado", ordenId: dataId };
    },

    async consultarOrden(pagoId: string): Promise<OrdenConsultada> {
      const pago = await llamar("GET", `/v1/payments/${encodeURIComponent(pagoId)}`);
      const solicitudId = pago?.external_reference ? String(pago.external_reference) : pago?.metadata?.solicitud_id ? String(pago.metadata.solicitud_id) : null;
      return {
        ordenId: solicitudId ?? `pago_${pagoId}`,
        pagada: pago?.status === "approved",
        montoCentavos: Math.round(Number(pago?.transaction_amount ?? 0) * 100),
        moneda: String(pago?.currency_id ?? "").toUpperCase(),
        metodo: pago?.payment_type_id ? String(pago.payment_type_id) : null,
        clienteProveedor: null,
        solicitudId,
      };
    },
  };
}
