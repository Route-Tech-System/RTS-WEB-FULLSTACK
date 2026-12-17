import prisma from '../lib/prisma.js';
import bcrypt from 'bcryptjs';

// Remove a senha antes de enviar os dados para o cliente
function removerSenha(gestor) {
  const { senha, ...dados } = gestor;
  return dados;
}

// LISTAR GESTORES
export async function listarGestores(req, res, next) {
  try {
    const gestores = await prisma.gestor.findMany();

    return res.json(gestores.map(removerSenha));
  } catch (erro) {
    next(erro);
  }
}

// BUSCAR GESTOR POR ID
export async function buscarGestor(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }

    const gestor = await prisma.gestor.findUnique({
      where: { id },
    });

    if (!gestor) {
      return res.status(404).json({
        erro: 'Gestor não encontrado.',
      });
    }

    return res.json(removerSenha(gestor));
  } catch (erro) {
    next(erro);
  }
}

// CADASTRAR GESTOR
export async function cadastrarGestor(req, res, next) {
  try {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({
        erro: 'Nome, e-mail e senha são obrigatórios.'
      });
    }

    if (senha.length < 8) {
      return res.status(400).json({
        erro: 'A senha deve ter pelo menos 8 caracteres.'
      });
    }

    const emailNormalizado = email.toLowerCase().trim();

    // Verifica se o e-mail já existe entre os gestores
    const gestorExistente = await prisma.gestor.findUnique({
      where: {
        email: emailNormalizado
      }
    });

    // Verifica se o e-mail já existe entre os motoristas
    const motoristaExistente = await prisma.motorista.findUnique({
      where: {
        email: emailNormalizado
      }
    });

    if (gestorExistente || motoristaExistente) {
      return res.status(409).json({
        erro: 'Este e-mail já está cadastrado.'
      });
    }

    // Criptografa a senha antes de salvar
    const senhaHash = await bcrypt.hash(senha, 12);

    const gestor = await prisma.gestor.create({
      data: {
        nome: nome.trim(),
        email: emailNormalizado,
        senha: senhaHash
      }
    });

    return res.status(201).json({
      mensagem: 'Gestor cadastrado com sucesso!',
      gestor: removerSenha(gestor)
    });
  } catch (erro) {
    next(erro);
  }
}

// ATUALIZAR GESTOR
export async function atualizarGestor(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: 'ID inválido.'
      });
    }

    const {
      nome,
      email,
      senha,
      ativo
    } = req.body;

    const dadosAtualizados = {};

    if (nome !== undefined) {
      dadosAtualizados.nome = nome;
    }

    if (email !== undefined) {
      const emailNormalizado = email.toLowerCase().trim();

      const outroGestor = await prisma.gestor.findFirst({
        where: {
          email: emailNormalizado,
          id: { not: id }
        }
      });

      const motorista = await prisma.motorista.findUnique({
        where: {
          email: emailNormalizado
        }
      });

      if (outroGestor || motorista) {
        return res.status(409).json({
          erro: 'Este e-mail já está cadastrado.'
        });
      }

      dadosAtualizados.email = emailNormalizado;
    }

    if (ativo !== undefined) {
      dadosAtualizados.ativo = ativo;
    }

    if (senha !== undefined) {
      if (senha.length < 8) {
        return res.status(400).json({
          erro: 'A senha deve ter pelo menos 8 caracteres.'
        });
      }

      dadosAtualizados.senha = await bcrypt.hash(senha, 12);
    }

    if (Object.keys(dadosAtualizados).length === 0) {
      return res.status(400).json({
        erro: 'Informe pelo menos um campo para atualizar.'
      });
    }

    const gestor = await prisma.gestor.update({
      where: { id },
      data: dadosAtualizados
    });

    return res.status(200).json({
      mensagem: 'Gestor atualizado com sucesso!',
      gestor: removerSenha(gestor)
    });
  } catch (erro) {
    next(erro);
  }
}

// EXCLUIR GESTOR
export async function excluirGestor(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }

    await prisma.gestor.delete({
      where: { id },
    });

    return res.json({
      mensagem: 'Gestor removido com sucesso!',
    });
  } catch (erro) {
    next(erro);
  }
}