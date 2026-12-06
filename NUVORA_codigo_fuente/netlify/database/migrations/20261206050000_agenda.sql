-- Agenda del consultorio.
--
-- Cada cita se cifra en el navegador con la llave del consultorio, igual que las notas: paciente, hora, motivo,
-- teléfono, notas y pago viajan ilegibles. El servidor solo conoce el día, para traer la semana que se mira.
-- Las citas no se borran: se marcan como eliminadas, y la bitácora registra quién las creó, cambió o quitó.

CREATE TABLE citas (
  id             uuid PRIMARY KEY,
  consultorio_id uuid NOT NULL REFERENCES consultorios (id),
  dia            date NOT NULL,
  cifrado        text NOT NULL,
  creado_por     uuid NOT NULL REFERENCES usuarios (id),
  creado_en      timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  eliminado_en   timestamptz
);
CREATE INDEX citas_consultorio_dia_idx ON citas (consultorio_id, dia);

-- CLINICO: el trabajo diario del consultorio. Sin DELETE: una cita solo se marca como eliminada.
GRANT SELECT, INSERT ON citas TO sigilo_clinico;
GRANT UPDATE (dia, cifrado, actualizado_en, eliminado_en) ON citas TO sigilo_clinico;
-- SOPORTE y CUENTAS no reciben ningún permiso sobre la agenda.

ALTER TABLE citas ENABLE ROW LEVEL SECURITY;
ALTER TABLE citas FORCE ROW LEVEL SECURITY;
CREATE POLICY clinico_propio ON citas TO sigilo_clinico
  USING (consultorio_id = sigilo_consultorio_actual()) WITH CHECK (consultorio_id = sigilo_consultorio_actual());
