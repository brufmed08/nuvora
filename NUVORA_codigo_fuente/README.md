# NUVORA

Expediente clínico electrónico por consultorio, de NUVORA Health Technologies. El contenido clínico se cifra en el navegador: ni soporte ni el servidor pueden leerlo. Soporte solo ve el nombre del paciente, su última consulta y su última receta.

**Estado:** probado en un entorno local. No se ha desplegado, no se ha probado con Conekta ni Mercado Pago reales y no ha pasado revisión legal ni prueba de seguridad externa. No guardes pacientes reales hasta terminar la lista de abajo.

## Antes de recibir pacientes reales

1. Constituir NUVORA Health Technologies y completar los marcadores. Para encontrarlos: `grep -rn "por definir\|por completar" public/`.
2. Pedir a un abogado que revise `public/legal/`, y quitar el aviso de borrador de cada página.
3. Pedir a la OMS permiso de uso comercial de las tablas de crecimiento.
4. Hacer una prueba de seguridad externa y corregir lo que encuentre.
5. Activar el segundo factor obligatorio en el equipo de Netlify.
6. Probar Conekta y Mercado Pago en modo de prueba y luego con pagos reales, incluidas tarjetas Toka y Broxel.
7. Hasta entonces, deja sin definir `VENTAS_ABIERTAS`. La página solo ofrecerá la lista de fundadores.

## Cómo está organizado

| Carpeta | Contenido |
|---|---|
| `netlify/functions/api.mts` | Función que atiende `/api/*` |
| `netlify/database/migrations/` | Esquema, roles limitados y Row Level Security |
| `src/servidor/` | Rutas, seguridad, planes y pagos |
| `public/` | Sitio estático, sin dependencias externas: venta, expediente, soporte y documentos legales |
| `public/js/cripto.js` | Cifrado en el navegador |
| `demo/` y `scripts/construir-demo.mjs` | Demostración con datos ficticios, sin servidor |
| `tests/` | Pruebas contra Postgres real y flujo completo en navegador |

## Correr en local

Requiere Node 20.12 o más reciente y Postgres. El dueño de la base debe poder crear roles.

```bash
npm ci
createdb sigilo_dev
for m in netlify/database/migrations/*.sql; do psql sigilo_dev -f "$m"; done
SIGILO_DB_URL=postgres://usuario:clave@127.0.0.1:5432/sigilo_dev PUERTO=8899 npx tsx scripts/servidor-local.mts
```

Abre `http://localhost:8899`. Este servidor usa la pasarela simulada, así que no hace cobros. Para crear la cuenta maestra, abre `/soporte.html#instalar` con el token `token-local`. En local el dueño también es `brufmed@gmail.com`, salvo que definas `DUENO_EMAIL` al arrancar el servidor.

## Pruebas

```bash
# Crea una base temporal por suite. Cambia la conexión con PRUEBAS_DB_ADMIN.
npm test

# Con el servidor local en marcha y una base recién creada:
CAPTURAS=capturas node tests/e2e/flujo-completo.mjs
```

La prueba en navegador usa Playwright, que no está en `package.json`: instálalo aparte si no lo tienes. Instala el panel de soporte en cada corrida, por eso necesita una base nueva.

## Desplegar en Netlify

1. Crea un proyecto nuevo. No uses el sitio de tu consultorio.
2. Activa Netlify Database. Las migraciones de `netlify/database/migrations/` se aplican al desplegar.
3. Define las variables de abajo.
4. Despliega primero una versión de prueba. Las versiones de prueba pueden tener acceso a datos, así que no las compartas una vez que haya información real.
5. Crea la cuenta maestra (ver abajo) y guarda tu primera contraseña y el segundo factor.
6. Borra `SOPORTE_TOKEN_INSTALACION` al terminar.
7. En Conekta, registra el webhook `https://TU-DOMINIO/api/webhooks/pago` con los eventos `order.paid`, `subscription.paid`, `subscription.payment_failed` y `subscription.canceled`. Copia su llave pública a `CONEKTA_LLAVE_WEBHOOK`.
8. Crea en Conekta los planes para cobro automático: uno por plan y periodo.
9. Si vas a cobrar también con Mercado Pago, configúralo (ver abajo).
10. Compra con tarjetas de prueba, activa una cuenta y revisa los correos.
11. Cuando todo lo anterior esté listo, define `VENTAS_ABIERTAS=si`.

### Variables

| Variable | Para qué | Valor |
|---|---|---|
| `SERVIDOR_CLAVE` | Cifra los secretos del segundo factor | Al menos 32 caracteres: `openssl rand -base64 48`. Márcala como secreta y no la cambies |
| `SOPORTE_TOKEN_INSTALACION` | Permite instalar el panel una vez | `openssl rand -hex 32`. Se borra después |
| `PAGOS_MODO` | Pasarela principal | `conekta` (por omisión) o `mercadopago`. Se ofrecen todas las que tengan sus llaves; esta va primero. `simulado` se niega a correr en producción |
| `DUENO_EMAIL` | Usuario de la cuenta maestra | Opcional. Por omisión `brufmed@gmail.com` |
| `VENTAS_ABIERTAS` | Abre las ventas | `si`. Sin ella, solo funciona la lista de fundadores |
| `CONEKTA_LLAVE_PRIVADA` | Crea órdenes | Llave privada de Conekta |
| `CONEKTA_LLAVE_WEBHOOK` | Verifica los avisos | Llave pública de firma; los saltos de línea pueden ir como `\n` |
| `CONEKTA_PLAN_<PLAN>_<PERIODO>` | Cobro automático | Por ejemplo `CONEKTA_PLAN_PROFESIONAL_MENSUAL`. `<PLAN>`: `ESENCIAL`, `PROFESIONAL` o `CLINICA`. `<PERIODO>`: `MENSUAL` o `ANUAL` |
| `MERCADOPAGO_ACCESS_TOKEN` | Crea los cobros de Mercado Pago | Access Token de producción (`APP_USR-…`); para probar, el de prueba |
| `MERCADOPAGO_SECRETO_WEBHOOK` | Verifica los avisos de Mercado Pago | Clave secreta que muestra Mercado Pago al configurar Webhooks |
| `RESEND_API_KEY` | Envía correos | Llave de Resend |
| `CORREO_REMITENTE` | Remitente de los correos | `NUVORA <acceso@tu-dominio>`, con el dominio verificado |
| `URL_BASE` | Enlaces y origen permitido | `https://tu-dominio`, sin diagonal final |

## Cuenta maestra (dueño)

La cuenta maestra es el administrador de soporte: genera códigos de prueba, autoriza solicitudes y ve métricas. Solo puede crearse con el correo del dueño, `brufmed@gmail.com` (cámbialo con `DUENO_EMAIL`).

1. Define `SOPORTE_TOKEN_INSTALACION` en Netlify y despliega.
2. Abre `/soporte.html#instalar`. El usuario ya viene puesto.
3. Escribe el token y pulsa **Crear cuenta y generar mi primera contraseña**. El sistema muestra tu usuario, tu primera contraseña y el secreto para tu app autenticadora (Google Authenticator, Authy…). Solo se muestran una vez.
4. Entra en `/soporte.html` o `/maestro` con tu correo, esa contraseña y el código de la app. La primera vez te pide crear una contraseña tuya.
5. Borra `SOPORTE_TOKEN_INSTALACION`.

La contraseña se genera en tu navegador: el servidor nunca la ve. Si la pierdes, nadie puede volver a abrir los nombres sellados, así que crea pronto un segundo administrador.

## Mercado Pago

Se ofrece junto a Conekta: quien compra elige el método de pago. Usa Checkout Pro, así que acepta tarjeta, efectivo en tiendas y saldo de Mercado Pago. Solo cobra por periodo: el cobro automático con tarjeta sigue siendo con Conekta. Para usar solo Mercado Pago, no definas las llaves de Conekta.

1. En [Tus integraciones](https://www.mercadopago.com.mx/developers/panel/app) crea una aplicación de Checkout Pro.
2. Copia el Access Token a `MERCADOPAGO_ACCESS_TOKEN`.
3. En **Webhooks**, registra `https://TU-DOMINIO/api/webhooks/mercadopago` con el evento **Pagos**. Copia la clave secreta a `MERCADOPAGO_SECRETO_WEBHOOK`.
4. Prueba primero con las credenciales y los usuarios de prueba de Mercado Pago.

El servidor solo da acceso después de volver a consultar el pago a Mercado Pago y comprobar que está aprobado, por el monto y la moneda pedidos.

## Lista de fundadores y origen de las ventas

La página es `/fundadores.html`. Un enlace de QR o de anuncio puede llevar su origen, por ejemplo `/fundadores.html?o=congreso-mazatlan-2026`. Solo se aceptan minúsculas, números y guiones. El administrador de soporte ve la lista y las altas por origen en **Métricas**.

## Marca

El logotipo está en `public/img/` (completo e ícono) y las tipografías, Montserrat, Inter y Fredoka (títulos del expediente), en `public/fonts/` con sus licencias OFL. El diseño del expediente está en `public/css/expediente.css`, limitado a la clase `.nv`, y los íconos en `public/js/iconos.js`. Los colores están en las variables de `public/css/sigilo.css`. El logotipo no lleva el símbolo ®: la marca aún no está registrada. Agrégalo solo cuando el IMPI conceda el registro; mientras tanto puedes usar ™.

## Herramientas clínicas

| Qué | Dónde | Cómo se actualiza |
|---|---|---|
| Catálogo CIE-10 (14,502 códigos en español) | `public/js/datos/cie10.js`, generado | `npm run construir:cie10` desde el paquete `cie10` (MIT) más las actualizaciones de la OMS que agrega `scripts/construir-cie10.mjs` |
| Guías de práctica clínica por diagnóstico | `public/js/datos/guias.js` | Enlaces a la página de versión vigente de cada organismo y búsquedas siempre al día (GPC de CENETEC/IMSS, PubMed últimos 5 años, NICE) |
| Catálogo de medicamentos (genérico, grupo, vía y presentaciones) | `public/js/datos/medicamentos.js` | A mano. No incluye dosis ni verifica nada |
| Documentos médicos | `public/js/documentos.js` | Plantillas: certificado, constancia, incapacidad, referencia, laboratorio, gabinete, consentimiento, resumen, libre y urgencias; con el módulo `hospital`, ingreso, evolución hospitalaria, egreso y defunción; con `pediatria`, nacimiento y egreso del recién nacido |
| Cartilla de vacunación | `public/js/vacunas.js` | A mano, con el esquema del PRONAM de Vacunación a lo largo de la vida (CSG). Revisa la fuente en cada actualización del Consejo |
| Prueba EDI | `public/js/desarrollo.js` | Grupos de edad y reglas de calificación global por bloques del manual de la Secretaría de Salud (2013). No reproduce los reactivos: el médico captura el color de cada área |
| Signos vitales | `public/js/signos.js` | Rangos normales de FC en vigilia y FR por edad de las tablas PALS. Solo marcan valores fuera de rango; no sugieren tratamiento |
| Agenda y cobros | `public/js/agenda.js` | Mensajes de WhatsApp, archivo de calendario y métodos de pago. Cada cita se cifra; el servidor solo guarda el día (`citas.dia`) |
| Diseño de recetas y documentos | `public/js/receta.js` | Colores, 13 tipografías, dos logos con posición y tamaño, marca de agua, firma, estilo de encabezado y papel. El servidor valida las opciones en `limpiarMarca` |

La búsqueda CIE-10 corre en el navegador: el diagnóstico no se envía a nadie para buscarlo. Al abrir una guía solo viaja el nombre del diagnóstico.

## Si cambias algo

- Reconstruye la demostración con `npm run construir:demo`, porque `public/demo.html` y `public/js/demo.js` se generan.
- Mantén a `sigilo_soporte` sin acceso al contenido clínico. Las pruebas de `tests/privacidad.test.mts` deben seguir pasando.
- No agregues verificación de dosis sin opinión regulatoria: podría volver al sistema un dispositivo médico.

## Licencias de terceros

Las dependencias usan licencias MIT, ISC o Apache 2.0. Los avisos de `who-growth-standards` están en `public/js/vendor/`. Sus datos son de la OMS, que no avala este producto.
