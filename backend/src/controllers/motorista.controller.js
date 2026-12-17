import prisma from '../lib/prisma.js';
import bcrypt from 'bcryptjs';

// Remove a senha antes de enviar os dados ao cliente.
function removerSenha(motorista) {
  const { senha, ...dados } = motorista;
  return dados;
}

// ======================================
// CALCULAR SITUAÇÃO DA CNH
// ======================================

function calcularStatusCnh(validadeCnh) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const validade = new Date(validadeCnh);
  validade.setHours(0, 0, 0, 0);

  const diferenca = Math.ceil(
    (validade - hoje) / (1000 * 60 * 60 * 24)
  );

  if (diferenca <= 0) return 'vencida';
  if (diferenca <= 30) return 'proxima';

  return 'em_dia';
}

// ======================================
// LISTAR MOTORISTAS
// ======================================

export async function listarMotoristas(req, res, next) {
  try {
    const motoristas = await prisma.motorista.findMany({
      orderBy: { nome: 'asc' }
    });

    const resultado = motoristas.map((motorista) => ({
      ...removerSenha(motorista),
      statusCnh: calcularStatusCnh(motorista.validadeCnh)
    }));

    return res.status(200).json(resultado);
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// BUSCAR MOTORISTA POR ID
// ======================================

export async function buscarMotorista(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }

    const motorista = await prisma.motorista.findUnique({
      where: { id }
    });

    if (!motorista) {
      return res.status(404).json({
        erro: 'Motorista não encontrado.'
      });
    }

    return res.status(200).json({
      ...removerSenha(motorista),
      statusCnh: calcularStatusCnh(motorista.validadeCnh)
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// CADASTRAR MOTORISTA
// ======================================

export async function cadastrarMotorista(req, res, next) {
  try {
    const {
      nome,
      matricula,
      cnh,
      categoriaCnh,
      validadeCnh,
      email,
      telefone,
      senha
    } = req.body;

    if (
      !nome ||
      !cnh ||
      !categoriaCnh ||
      !validadeCnh ||
      !email ||
      !senha
    ) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios.'
      });
    }

    if (senha.length < 8) {
      return res.status(400).json({
        erro: 'A senha deve ter pelo menos 8 caracteres.'
      });
    }

    const emailNormalizado = email.toLowerCase().trim();

    // Verifica se o e-mail já pertence a um gestor
    const gestorExistente = await prisma.gestor.findUnique({
      where: {
        email: emailNormalizado
      }
    });

    if (gestorExistente) {
      return res.status(409).json({
        erro: 'Este e-mail já está cadastrado para um gestor.'
      });
    }

    // Criptografa a senha
    const senhaHash = await bcrypt.hash(senha, 12);

    const motorista = await prisma.motorista.create({
      data: {
        nome: nome.trim(),
        matricula: matricula || null,
        cnh,
        categoriaCnh,
        validadeCnh: new Date(validadeCnh),
        email: emailNormalizado,
        telefone: telefone || null,
        senha: senhaHash
      }
    });

    return res.status(201).json({
      mensagem: 'Motorista cadastrado com sucesso!',
      motorista: removerSenha(motorista)
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// ATUALIZAR MOTORISTA
// ======================================

export async function atualizarMotorista(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: 'ID inválido.'
      });
    }

    const {
      nome,
      matricula,
      cnh,
      categoriaCnh,
      validadeCnh,
      email,
      telefone,
      senha,
      ativo
    } = req.body;

    const dados = {};

    if (nome !== undefined) dados.nome = nome;
    if (matricula !== undefined) dados.matricula = matricula || null;
    if (cnh !== undefined) dados.cnh = cnh;
    if (categoriaCnh !== undefined) dados.categoriaCnh = categoriaCnh;
    if (validadeCnh !== undefined) dados.validadeCnh = new Date(validadeCnh);
    if (email !== undefined) {
      const emailNormalizado = email.toLowerCase().trim();

      const emailGestor = await prisma.gestor.findFirst({
        where: {
          email: emailNormalizado
        }
      });

      if (emailGestor) {
        return res.status(409).json({
          erro: 'Este e-mail já está cadastrado para um gestor.'
        });
      }

      dados.email = emailNormalizado;
    }

    if (telefone !== undefined) dados.telefone = telefone || null;
    if (ativo !== undefined) dados.ativo = ativo;

    if (senha !== undefined) {
      if (senha.length < 8) {
        return res.status(400).json({
          erro: 'A senha deve ter pelo menos 8 caracteres.'
        });
      }

      dados.senha = await bcrypt.hash(senha, 12);
    }

    if (Object.keys(dados).length === 0) {
      return res.status(400).json({
        erro: 'Informe pelo menos um campo para atualizar.'
      });
    }

    const motorista = await prisma.motorista.update({
      where: { id },
      data: dados
    });

    return res.status(200).json({
      mensagem: 'Motorista atualizado com sucesso!',
      motorista: removerSenha(motorista)
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// EXCLUIR MOTORISTA
// ======================================

export async function excluirMotorista(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }

    await prisma.motorista.delete({
      where: { id }
    });

    return res.status(200).json({
      mensagem: 'Motorista removido com sucesso!'
    });
  } catch (erro) {
    next(erro);
  }
}