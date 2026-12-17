import prisma from '../lib/prisma.js';

// ======================================
// LISTAR VEÍCULOS
// GET /veiculos
// ======================================

export async function listarVeiculos(req, res, next) {
  try {
    const { status } = req.query;

    const veiculos = await prisma.veiculo.findMany({
      where: status ? { status } : undefined
    });

    return res.status(200).json(veiculos);

  } catch (erro) {
    next(erro);
  }
}

// ======================================
// BUSCAR VEÍCULO POR ID
// GET /veiculos/:id
// ======================================

export async function buscarVeiculo(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: 'ID inválido.'
      });
    }

    const veiculo = await prisma.veiculo.findUnique({
      where: { id }
    });

    if (!veiculo) {
      return res.status(404).json({
        erro: 'Veículo não encontrado.'
      });
    }

    return res.status(200).json(veiculo);

  } catch (erro) {
    next(erro);
  }
}

// ======================================
// CADASTRAR VEÍCULO
// POST /veiculos
// ======================================

export async function cadastrarVeiculo(req, res, next) {
  try {
    const {
      marca,
      modelo,
      placa,
      ano,
      combustivel,
      status,
      quilometragem
    } = req.body;

    const veiculo = await prisma.veiculo.create({
      data: {
        marca,
        modelo,
        placa: placa.toUpperCase(),
        ano,
        combustivel,
        status,
        quilometragem: quilometragem ?? 0
      }
    });

    return res.status(201).json({
      mensagem: 'Veículo cadastrado com sucesso!',
      veiculo
    });

  } catch (erro) {
    next(erro);
  }
}

// ======================================
// ATUALIZAR VEÍCULO
// PUT /veiculos/:id
// ======================================

export async function atualizarVeiculo(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: 'ID inválido.'
      });
    }

    // Copia somente os campos enviados na requisição
    const dadosAtualizacao = { ...req.body };

    // Converte a placa somente se ela foi enviada
    if (dadosAtualizacao.placa !== undefined) {
      dadosAtualizacao.placa = dadosAtualizacao.placa.toUpperCase();
    }

    const veiculo = await prisma.veiculo.update({
      where: { id },
      data: dadosAtualizacao
    });

    return res.status(200).json({
      mensagem: 'Veículo atualizado com sucesso!',
      veiculo
    });

  } catch (erro) {
    next(erro);
  }
}

// ======================================
// EXCLUIR VEÍCULO
// DELETE /veiculos/:id
// ======================================

export async function excluirVeiculo(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: 'ID inválido.'
      });
    }

    await prisma.veiculo.delete({
      where: { id }
    });

    return res.status(200).json({
      mensagem: 'Veículo removido com sucesso!'
    });

  } catch (erro) {
    next(erro);
  }
}