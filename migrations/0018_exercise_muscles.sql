-- Zona del cuerpo de cada ejercicio.
-- El sistema la propone a partir del nombre; aquí se guardan solo las correcciones de Yohi,
-- por nombre de ejercicio, para que una corrección valga en todas las rutinas (pasadas y futuras).
CREATE TABLE exercise_muscles (
  name_key   TEXT PRIMARY KEY,            -- nombre normalizado (minúsculas, sin tildes)
  muscle     TEXT NOT NULL,               -- clave de la zona: pecho, espalda, gluteos…
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
