-- Avisos por correo de plan por vencer / vencido: uno por plan y tipo, para no repetirlos.
CREATE TABLE expiry_notices (
  plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL CHECK (kind IN ('soon','expired')),
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (plan_id, kind)
);
