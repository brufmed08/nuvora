-- Prueba gratis de 3 meses: códigos que genera la cuenta maestra y solicitudes que ella autoriza.
-- El código del servidor ya usaba estas tablas, pero faltaban en el esquema.

ALTER TABLE consultorios ADD COLUMN IF NOT EXISTS en_prueba boolean NOT NULL DEFAULT false;
GRANT SELECT (en_prueba) ON consultorios TO sigilo_soporte;

CREATE TABLE codigos_prueba (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo      text NOT NULL UNIQUE CHECK (char_length(codigo) BETWEEN 4 AND 40),
  nota        text,
  usos        integer NOT NULL DEFAULT 0 CHECK (usos >= 0),
  usos_max    integer NOT NULL DEFAULT 1 CHECK (usos_max BETWEEN 1 AND 500),
  expira_en   timestamptz,
  revocado_en timestamptz,
  creado_por  uuid REFERENCES soporte_usuarios (id),
  creado_en   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE solicitudes_prueba (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_id          uuid NOT NULL REFERENCES codigos_prueba (id),
  email              text NOT NULL,
  nombre_medico      text NOT NULL,
  nombre_consultorio text NOT NULL,
  telefono           text NOT NULL,
  especialidad       text,
  ciudad             text,
  plan               text NOT NULL CHECK (plan IN ('esencial', 'profesional', 'clinica')),
  necesidades        text NOT NULL,
  acepto_terminos_en timestamptz NOT NULL,
  estado             text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  aviso_whatsapp     text,
  revisado_por       uuid REFERENCES soporte_usuarios (id),
  revisado_en        timestamptz,
  nota_revision      text,
  consultorio_id     uuid REFERENCES consultorios (id),
  creado_en          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX solicitudes_prueba_email_idx ON solicitudes_prueba (email, estado);

GRANT SELECT, INSERT, UPDATE ON codigos_prueba TO sigilo_cuentas;
GRANT SELECT, INSERT, UPDATE ON solicitudes_prueba TO sigilo_cuentas;
