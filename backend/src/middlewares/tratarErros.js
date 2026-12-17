import { ZodError } from 'zod';

// ======================================
// MIDDLEWARES DE TRATAMENTO DE ERROS
// ======================================

export function naoEncontrada(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

export function tratarErros(erro, req, res, next) {
  if (erro instanceof ZodError) {
    return res.status(400).json({
      erro: 'Dados inválidos',
      detalhes: erro.issues.map((i) => ({
        campo: i.path.join('.'),
        mensagem: i.message,
      })),
    });
  }
  if (erro.code === 'P2025') {
    return res.status(404).json({ erro: 'Registro não encontrado' });
  }
  if (erro.code === 'P2002') {
    return res.status(409).json({ erro: 'Já existe um registro com esse valor' });
  }
  if (erro.code === 'P2003') {
    return res.status(409).json({ erro: 'Este registro está ligado a outros dados' });
  }
  console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
}