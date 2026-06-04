const express = require('express');
const router  = express.Router();
const { body, param, query } = require('express-validator');
const AlunoController = require('../controllers/alunoController');

// ── Validações de ID ──────────────────────────────────────────────────────────
const validarId = [
  param('id').isInt({ min: 1 }).withMessage('ID deve ser um inteiro positivo.'),
];

// ── Validações de criação ─────────────────────────────────────────────────────
// Espelha as validações de adicionarAluno() do index.html
const validarCriar = [
  body('nome')
    .trim()
    .notEmpty().withMessage('⚠️ Informe o nome do aluno.')
    .isLength({ min: 2 }).withMessage('⚠️ Nome muito curto.')
    .isLength({ max: 150 }).withMessage('Nome deve ter no máximo 150 caracteres.'),

  body('sala')
    .notEmpty().withMessage('⚠️ Selecione a turma.')
    .toUpperCase()
    .isIn(['A', 'B', 'C']).withMessage('Sala inválida. Use: A, B ou C.'),

  body('turno')
    .notEmpty().withMessage('⚠️ Selecione o turno.')
    .isIn(['Matutino', 'Vespertino', 'Noturno'])
    .withMessage('Turno inválido. Use: Matutino, Vespertino ou Noturno.'),

  body('hora_entrada')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('hora_entrada deve ser HH:MM — ex: 07:30.'),
];

// ── Validações de atualização ─────────────────────────────────────────────────
const validarAtualizar = [
  body('nome').optional()
    .trim().isLength({ min: 2 }).withMessage('⚠️ Nome muito curto.')
    .isLength({ max: 150 }),

  body('sala').optional()
    .toUpperCase()
    .isIn(['A', 'B', 'C']).withMessage('Sala inválida.'),

  body('turno').optional()
    .isIn(['Matutino', 'Vespertino', 'Noturno']).withMessage('Turno inválido.'),

  body('hora_entrada').optional({ nullable: true, checkFalsy: true })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('hora_entrada deve ser HH:MM.'),
];

// ── Validações de query (filtros) ─────────────────────────────────────────────
const validarFiltros = [
  query('sala').optional()
    .custom(v => ['A','B','C','todas'].includes(v.toUpperCase()))
    .withMessage('sala deve ser A, B, C ou todas.'),
  query('turno').optional()
    .isIn(['Matutino','Vespertino','Noturno','todos'])
    .withMessage('turno inválido.'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 200 }),
];

// ── Rotas ─────────────────────────────────────────────────────────────────────

// Lista com filtros  →  aplicarFiltros() com fSala e fTurno
router.get('/',            validarFiltros,                       AlunoController.listar);

// Agrupado {A,B,C}   →  db = { A:[], B:[], C:[] }
router.get('/agrupado',    validarFiltros,                       AlunoController.listarAgrupado);

// Contadores         →  atualizarContadores()
router.get('/contadores',                                        AlunoController.contadores);

// Buscar por ID
router.get('/:id',         validarId,                           AlunoController.buscarPorId);

// Criar              →  adicionarAluno()
router.post('/',           validarCriar,                        AlunoController.criar);

// Atualizar
router.put('/:id',         [...validarId, ...validarAtualizar], AlunoController.atualizar);

// Remover (soft)     →  removerAluno() + renumerar()
router.delete('/:id',      validarId,                           AlunoController.remover);

// Excluir permanente
router.delete('/:id/permanente', validarId,                     AlunoController.excluirPermanente);

module.exports = router;
