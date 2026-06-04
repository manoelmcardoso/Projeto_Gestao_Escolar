const naoEncontrado = (req, res) => {
  res.status(404).json({
    sucesso:  false,
    mensagem: `Rota não encontrada: ${req.method} ${req.originalUrl}`,
  });
};

const tratarErro = (err, req, res, next) => {
  console.error('❌', err.message);

  // Violação de UNIQUE (nome + sala) — regra do HTML
  if (err.code === '23505') {
    return res.status(409).json({
      sucesso:  false,
      mensagem: 'Aluno já cadastrado nesta sala.',
      detalhe:  err.detail,
    });
  }

  return res.status(500).json({
    sucesso:  false,
    mensagem: 'Erro interno do servidor.',
    erro:     process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
};

module.exports = { naoEncontrado, tratarErro };
