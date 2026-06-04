require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const alunoRoutes = require('./routes/alunoRoutes');
const { naoEncontrado, tratarErro } = require('./middlewares/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve o index.html original em /
app.use(express.static(path.join(__dirname, '..', 'public')));

if (process.env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api', (_req, res) => {
  res.json({
    sistema: 'Escola Estelhar ⭐ — API REST',
    versao:  '2.0.0',
    status:  'online',
    salas:   ['A', 'B', 'C'],
    turnos:  ['Matutino', 'Vespertino', 'Noturno'],
    rotas: {
      'GET  /api/alunos':                  'Lista com filtros ?sala=&turno=&page=&limit=',
      'GET  /api/alunos/agrupado':         'Estrutura { A:[...], B:[...], C:[...] }',
      'GET  /api/alunos/contadores':       'Total, por sala e por turno',
      'GET  /api/alunos/:id':              'Buscar aluno por ID',
      'POST /api/alunos':                  'Cadastrar aluno',
      'PUT  /api/alunos/:id':              'Atualizar aluno',
      'DELETE /api/alunos/:id':            'Remover (soft delete + renumeração)',
      'DELETE /api/alunos/:id/permanente': 'Excluir permanentemente',
    },
  });
});

// ── Rotas ─────────────────────────────────────────────────────────────────────
app.use('/api/alunos', alunoRoutes);

// ── Erros ─────────────────────────────────────────────────────────────────────
app.use(naoEncontrado);
app.use(tratarErro);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   ⭐  Escola Estelhar — API REST v2.0            ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  🚀  http://localhost:${PORT}                       ║`);
  console.log(`║  🌐  Frontend: http://localhost:${PORT}/             ║`);
  console.log('║                                                  ║');
  console.log('║  GET    /api/alunos?sala=A&turno=Matutino        ║');
  console.log('║  GET    /api/alunos/agrupado                     ║');
  console.log('║  GET    /api/alunos/contadores                   ║');
  console.log('║  POST   /api/alunos                              ║');
  console.log('║  PUT    /api/alunos/:id                          ║');
  console.log('║  DELETE /api/alunos/:id                          ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
