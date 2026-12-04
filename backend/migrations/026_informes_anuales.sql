-- Informe anual: un enlace público permanente por año (mismo patrón que informes_cierre_nivel).
-- Mientras "congelado" sea FALSE los datos se calculan en vivo. Se congela solo cuando el año
-- ya terminó (primera vez que alguien lo abre en un año posterior) o con el botón "Congelar".
CREATE TABLE IF NOT EXISTS informes_anuales (
  id            SERIAL PRIMARY KEY,
  anio          INTEGER NOT NULL UNIQUE,
  token         TEXT NOT NULL UNIQUE,
  congelado     BOOLEAN NOT NULL DEFAULT FALSE,
  snapshot      JSONB,
  generado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  congelado_en  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_informes_anuales_token ON informes_anuales(token);
