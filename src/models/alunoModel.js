/**
 * AlunoModel — Escola Estelhar
 *
 * Mapeamento completo das funções do index.html:
 *
 *  adicionarAluno()     → criar()
 *  removerAluno()       → remover()       [soft-delete + renumerar]
 *  renumerar(s)         → _renumerar()    [chamado internamente]
 *  atualizarContadores() → contadores()
 *  aplicarFiltros()     → listarComFiltros() / listarAgrupado()
 *  db = {A,B,C}         → listarAgrupado() retorna { A:[...], B:[...], C:[...] }
 */

const db = require('../config/database');

class AlunoModel {

  // ── Listar com filtros ─────────────────────────────────────────
  // Espelha: aplicarFiltros() com fSala e fTurno
  static async listarComFiltros({ sala = 'todas', turno = 'todos', page = 1, limit = 50 } = {}) {
    const conds  = ['a.ativo = TRUE'];
    const vals   = [];
    let   idx    = 1;

    if (sala  !== 'todas') { conds.push(`a.sala  = $${idx++}`); vals.push(sala.toUpperCase()); }
    if (turno !== 'todos') { conds.push(`a.turno = $${idx++}`); vals.push(turno); }

    const where  = `WHERE ${conds.join(' AND ')}`;
    const offset = (page - 1) * limit;

    const sql = `
      SELECT a.*,
             TO_CHAR(a.hora_entrada, 'HH24:MI') AS hora_fmt,
             -- avatar gerado igual ao JS: n.split(" ").slice(0,2).map(p=>p[0]).join("").toUpperCase()
             UPPER(
               LEFT(SPLIT_PART(a.nome, ' ', 1), 1) ||
               COALESCE(LEFT(NULLIF(SPLIT_PART(a.nome, ' ', 2), ''), 1), '')
             ) AS avatar
      FROM   alunos a
      ${where}
      ORDER  BY a.sala, a.posicao, a.id
      LIMIT  $${idx++} OFFSET $${idx++}
    `;

    const sqlCount = `SELECT COUNT(*) FROM alunos a ${where}`;

    const [rows, count] = await Promise.all([
      db.query(sql, [...vals, limit, offset]),
      db.query(sqlCount, vals),
    ]);

    return {
      data:  rows.rows,
      total: parseInt(count.rows[0].count),
      page:  parseInt(page),
      limit: parseInt(limit),
    };
  }

  // ── Listar agrupado por sala ───────────────────────────────────
  // Retorna: { A:[...], B:[...], C:[...] }  ← igual ao db = {A,B,C} do HTML
  static async listarAgrupado({ turno = 'todos' } = {}) {
    const conds = ['a.ativo = TRUE'];
    const vals  = [];

    if (turno !== 'todos') { conds.push(`a.turno = $1`); vals.push(turno); }

    const sql = `
      SELECT a.*,
             TO_CHAR(a.hora_entrada, 'HH24:MI') AS hora_fmt,
             UPPER(
               LEFT(SPLIT_PART(a.nome, ' ', 1), 1) ||
               COALESCE(LEFT(NULLIF(SPLIT_PART(a.nome, ' ', 2), ''), 1), '')
             ) AS avatar
      FROM   alunos a
      WHERE  ${conds.join(' AND ')}
      ORDER  BY a.sala, a.posicao, a.id
    `;

    const { rows } = await db.query(sql, vals);

    const agrupado = { A: [], B: [], C: [] };
    rows.forEach(r => agrupado[r.sala].push(r));
    return agrupado;
  }

  // ── Buscar por ID ──────────────────────────────────────────────
  static async buscarPorId(id) {
    const { rows } = await db.query(
      `SELECT *, TO_CHAR(hora_entrada,'HH24:MI') AS hora_fmt FROM alunos WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  // ── Criar aluno ────────────────────────────────────────────────
  // Espelha: adicionarAluno() — valida nome, sala, turno e duplicata
  static async criar({ nome, sala, turno, hora_entrada }) {
    nome = nome.trim();
    sala = sala.toUpperCase();

    // ⚠️ Nome muito curto — mesma regra do HTML
    if (nome.length < 2) throw new Error('⚠️ Nome muito curto.');

    // Verifica duplicata na sala: db[s].some(a => a.n.toLowerCase() === n.toLowerCase())
    const dup = await db.query(
      `SELECT id FROM alunos WHERE LOWER(nome) = LOWER($1) AND sala = $2 AND ativo = TRUE`,
      [nome, sala]
    );
    if (dup.rows.length) throw new Error(`⚠️ "${nome}" já está na Sala ${sala}.`);

    const sql = `
      INSERT INTO alunos (nome, sala, turno, hora_entrada)
      VALUES ($1, $2, $3, $4)
      RETURNING *, TO_CHAR(hora_entrada,'HH24:MI') AS hora_fmt
    `;
    const { rows } = await db.query(sql, [nome, sala, turno, hora_entrada || null]);
    return rows[0];
  }

  // ── Atualizar aluno ────────────────────────────────────────────
  static async atualizar(id, campos) {
    const permitidos = ['nome', 'sala', 'turno', 'hora_entrada'];
    const sets  = [];
    const vals  = [];
    let   idx   = 1;

    for (const [k, v] of Object.entries(campos)) {
      if (!permitidos.includes(k)) continue;
      const val = k === 'sala' ? String(v).toUpperCase() : v;
      sets.push(`${k} = $${idx++}`);
      vals.push(val ?? null);
    }

    if (!sets.length) throw new Error('Nenhum campo válido informado para atualizar.');

    vals.push(id);
    const sql = `
      UPDATE alunos SET ${sets.join(', ')}
      WHERE  id = $${idx} AND ativo = TRUE
      RETURNING *, TO_CHAR(hora_entrada,'HH24:MI') AS hora_fmt
    `;
    const { rows } = await db.query(sql, vals);
    return rows[0] || null;
  }

  // ── Remover (soft delete) ──────────────────────────────────────
  // Espelha: removerAluno() → filtra do db[s] + renumera
  static async remover(id) {
    const { rows } = await db.query(
      `UPDATE alunos SET ativo = FALSE WHERE id = $1 AND ativo = TRUE RETURNING *`,
      [id]
    );
    if (!rows[0]) return null;

    // renumerar(s) do JS
    await this._renumerar(rows[0].sala);
    return rows[0];
  }

  // ── Excluir permanente ─────────────────────────────────────────
  static async excluirPermanente(id) {
    const sel = await db.query(`SELECT sala FROM alunos WHERE id = $1`, [id]);
    if (!sel.rows[0]) return null;

    const { rows } = await db.query(
      `DELETE FROM alunos WHERE id = $1 RETURNING *`, [id]
    );
    if (rows[0]) await this._renumerar(rows[0].sala);
    return rows[0] || null;
  }

  // ── Contadores ─────────────────────────────────────────────────
  // Espelha: atualizarContadores() → total, salas {A,B,C}, turnos {mat,ves,not}
  static async contadores() {
    const { rows } = await db.query(`
      SELECT sala, turno, COUNT(*) AS qtd
      FROM   alunos
      WHERE  ativo = TRUE
      GROUP  BY sala, turno
    `);

    const res = {
      total:  0,
      salas:  { A: 0, B: 0, C: 0 },
      // espelha h-mat / h-ves / h-not do HTML
      turnos: { Matutino: 0, Vespertino: 0, Noturno: 0 },
    };

    rows.forEach(({ sala, turno, qtd }) => {
      const q = parseInt(qtd);
      res.salas[sala]   = (res.salas[sala]   || 0) + q;
      res.turnos[turno] = (res.turnos[turno] || 0) + q;
      res.total += q;
    });

    return res;
  }

  // ── Renumeração interna ────────────────────────────────────────
  // Espelha: renumerar(s) do HTML — recalcula student-number de cada sala
  static async _renumerar(sala) {
    await db.query(`
      WITH ranked AS (
        SELECT id,
               ROW_NUMBER() OVER (ORDER BY created_at, id) AS rn
        FROM   alunos
        WHERE  sala = $1 AND ativo = TRUE
      )
      UPDATE alunos a
      SET    posicao = r.rn
      FROM   ranked r
      WHERE  a.id = r.id
    `, [sala]);
  }
}

module.exports = AlunoModel;
