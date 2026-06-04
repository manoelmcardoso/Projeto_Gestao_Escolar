-- ================================================================
-- Escola Estelhar ⭐ — Schema SQL
-- Mapeado do index.html:
--   db = { A:[], B:[], C:[] }       → tabela alunos + coluna sala
--   { n, t, h }                     → nome, turno, hora_entrada
--   Matutino | Vespertino | Noturno → CHECK no turno
--   nome único por sala             → CONSTRAINT uq_nome_sala
-- ================================================================

-- Execute primeiro (se necessário):
-- CREATE DATABASE escola_estelhar;

CREATE TABLE IF NOT EXISTS alunos (
  id            SERIAL        PRIMARY KEY,

  -- "n" do objeto JS
  nome          VARCHAR(150)  NOT NULL,

  -- chave do objeto db: db.A / db.B / db.C
  sala          CHAR(1)       NOT NULL
                CHECK (sala IN ('A','B','C')),

  -- "t" do objeto JS
  turno         VARCHAR(20)   NOT NULL
                CHECK (turno IN ('Matutino','Vespertino','Noturno')),

  -- "h" do objeto JS (opcional — ⏰ exibido no card)
  hora_entrada  TIME,

  -- número exibido no card (student-number), recalculado por trigger
  posicao       INTEGER       NOT NULL DEFAULT 1,

  -- soft-delete (removerAluno faz ativo=FALSE em vez de DELETE físico)
  ativo         BOOLEAN       NOT NULL DEFAULT TRUE,

  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  -- Regra do JS: db[s].some(a => a.n.toLowerCase() === n.toLowerCase())
  CONSTRAINT uq_nome_sala UNIQUE (nome, sala)
);

-- ── Índices ──────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_alunos_sala   ON alunos(sala);
CREATE INDEX IF NOT EXISTS idx_alunos_turno  ON alunos(turno);
CREATE INDEX IF NOT EXISTS idx_alunos_ativo  ON alunos(ativo);

-- ── Trigger: atualiza updated_at ─────────────────────────────────
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_updated_at
  BEFORE UPDATE ON alunos
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ── Trigger: renumera posição após INSERT (espelha renumerar(s)) ──
CREATE OR REPLACE FUNCTION fn_renum_posicao()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  WITH ranked AS (
    SELECT id,
           ROW_NUMBER() OVER (
             PARTITION BY sala
             ORDER BY created_at, id
           ) AS rn
    FROM alunos
    WHERE sala = NEW.sala AND ativo = TRUE
  )
  UPDATE alunos a
  SET    posicao = r.rn
  FROM   ranked r
  WHERE  a.id = r.id;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_renum_insert
  AFTER INSERT ON alunos
  FOR EACH ROW EXECUTE FUNCTION fn_renum_posicao();

-- ── Dados de exemplo ─────────────────────────────────────────────
INSERT INTO alunos (nome, sala, turno, hora_entrada) VALUES
  ('Ana Beatriz',     'A', 'Matutino',   '07:30'),
  ('Bruno Carvalho',  'A', 'Vespertino', '13:00'),
  ('Carla Souza',     'B', 'Matutino',   '07:30'),
  ('Diego Lima',      'B', 'Noturno',    '19:00'),
  ('Emília Ramos',    'C', 'Vespertino', '13:00'),
  ('Felipe Torres',   'C', 'Noturno',     NULL)
ON CONFLICT DO NOTHING;
