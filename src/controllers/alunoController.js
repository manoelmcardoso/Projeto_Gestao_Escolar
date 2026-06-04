const AlunoModel = require('../models/alunoModel');
const { validationResult } = require('express-validator');

class AlunoController {

  // GET /api/alunos?sala=A&turno=Matutino&page=1&limit=50
  // → aplicarFiltros() com fSala e fTurno
  static async listar(req, res) {
    try {
      const { sala = 'todas', turno = 'todos', page = 1, limit = 50 } = req.query;
      const resultado = await AlunoModel.listarComFiltros({ sala, turno, page, limit });
      return res.status(200).json({ sucesso: true, ...resultado });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao listar alunos.', erro: err.message });
    }
  }

  // GET /api/alunos/agrupado?turno=todos
  // → retorna { A:[...], B:[...], C:[...] }  (estrutura db = {A,B,C} do HTML)
  static async listarAgrupado(req, res) {
    try {
      const { turno = 'todos' } = req.query;
      const data = await AlunoModel.listarAgrupado({ turno });
      return res.status(200).json({ sucesso: true, data });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao agrupar.', erro: err.message });
    }
  }

  // GET /api/alunos/contadores
  // → atualizarContadores() do HTML: total, salas, turnos
  static async contadores(req, res) {
    try {
      const data = await AlunoModel.contadores();
      return res.status(200).json({ sucesso: true, data });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro nos contadores.', erro: err.message });
    }
  }

  // GET /api/alunos/:id
  static async buscarPorId(req, res) {
    try {
      const aluno = await AlunoModel.buscarPorId(req.params.id);
      if (!aluno) return res.status(404).json({ sucesso: false, mensagem: 'Aluno não encontrado.' });
      return res.status(200).json({ sucesso: true, data: aluno });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao buscar.', erro: err.message });
    }
  }

  // POST /api/alunos
  // → adicionarAluno() do HTML
  static async criar(req, res) {
    const erros = validationResult(req);
    if (!erros.isEmpty()) {
      return res.status(422).json({ sucesso: false, mensagem: 'Dados inválidos.', erros: erros.array() });
    }
    try {
      const aluno = await AlunoModel.criar(req.body);
      return res.status(201).json({
        sucesso:  true,
        mensagem: `✅ ${aluno.nome} adicionado à Sala ${aluno.sala}`,
        data:     aluno,
      });
    } catch (err) {
      const status = err.message.includes('já está na Sala') ? 409 : 500;
      return res.status(status).json({ sucesso: false, mensagem: err.message });
    }
  }

  // PUT /api/alunos/:id
  static async atualizar(req, res) {
    const erros = validationResult(req);
    if (!erros.isEmpty()) {
      return res.status(422).json({ sucesso: false, mensagem: 'Dados inválidos.', erros: erros.array() });
    }
    try {
      const aluno = await AlunoModel.atualizar(req.params.id, req.body);
      if (!aluno) return res.status(404).json({ sucesso: false, mensagem: 'Aluno não encontrado.' });
      return res.status(200).json({ sucesso: true, mensagem: 'Aluno atualizado.', data: aluno });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao atualizar.', erro: err.message });
    }
  }

  // DELETE /api/alunos/:id
  // → removerAluno() do HTML: soft delete + renumerar()
  static async remover(req, res) {
    try {
      const aluno = await AlunoModel.remover(req.params.id);
      if (!aluno) return res.status(404).json({ sucesso: false, mensagem: 'Aluno não encontrado.' });
      return res.status(200).json({
        sucesso:  true,
        mensagem: `🗑️ ${aluno.nome} removido`,
        data:     aluno,
      });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao remover.', erro: err.message });
    }
  }

  // DELETE /api/alunos/:id/permanente
  static async excluirPermanente(req, res) {
    try {
      const aluno = await AlunoModel.excluirPermanente(req.params.id);
      if (!aluno) return res.status(404).json({ sucesso: false, mensagem: 'Aluno não encontrado.' });
      return res.status(200).json({ sucesso: true, mensagem: 'Aluno excluído permanentemente.', data: aluno });
    } catch (err) {
      return res.status(500).json({ sucesso: false, mensagem: 'Erro ao excluir.', erro: err.message });
    }
  }
}

module.exports = AlunoController;
