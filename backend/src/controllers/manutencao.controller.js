import prisma from '../lib/prisma.js';

// ======================================
// INTERVALOS DE MANUTENÇÃO
// ======================================

const INTERVALOS = {
  revisao: { km: 10000, meses: 6 },
  'troca de oleo': { km: 5000, meses: 6 },
  pneus: { km: 40000, meses: 36 },
  freios: { km: 20000, meses: 24 }
};

// ======================================
// LISTAR MANUTENÇÕES
// ======================================

export async function listarManutencoes(req, res, next) {
  try {
    const manutencoes = await prisma.manutencao.findMany({
      include: {
        veiculo: true
      },
      orderBy: {
        data: 'desc'
      }
    });

    return res.status(200).json(manutencoes);
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// CADASTRAR MANUTENÇÃO
// ======================================

export async function cadastrarManutencao(req, res, next) {
  try {
    const {
      veiculoId,
      tipo,
      data,
      quilometragem,
      custo,
      proximaRevisaoKm
    } = req.body;

    if (!veiculoId || !tipo || !data || quilometragem === undefined || custo === undefined) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios.'
      });
    }

    const veiculo = await prisma.veiculo.findUnique({
      where: { id: Number(veiculoId) }
    });

    if (!veiculo) {
      return res.status(404).json({
        erro: 'Veículo não encontrado.'
      });
    }

    const manutencao = await prisma.manutencao.create({
      data: {
        veiculoId: Number(veiculoId),
        tipo,
        data: new Date(data),
        quilometragem: Number(quilometragem),
        custo: Number(custo),
        proximaRevisaoKm:
          proximaRevisaoKm !== undefined && proximaRevisaoKm !== null
            ? Number(proximaRevisaoKm)
            : null
      },
      include: {
        veiculo: true
      }
    });

    return res.status(201).json({
      mensagem: 'Manutenção cadastrada com sucesso!',
      manutencao
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// CONSULTAR PRÓXIMA REVISÃO DO VEÍCULO
// ======================================

export async function buscarRevisaoVeiculo(req, res, next) {
  try {
    const veiculoId = Number(req.params.id);

    if (!Number.isInteger(veiculoId) || veiculoId <= 0) {
      return res.status(400).json({
        erro: 'ID do veículo inválido.'
      });
    }

    const veiculo = await prisma.veiculo.findUnique({
      where: { id: veiculoId }
    });

    if (!veiculo) {
      return res.status(404).json({
        erro: 'Veículo não encontrado.'
      });
    }

    const manutencao = await prisma.manutencao.findFirst({
      where: { veiculoId },
      orderBy: { data: 'desc' }
    });

    if (!manutencao) {
      return res.status(200).json({
        mensagem: 'Nenhuma manutenção registrada para este veículo.',
        veiculoId,
        proximaRevisaoKm: null
      });
    }

    const intervalo = INTERVALOS[manutencao.tipo.toLowerCase()];
    const proximaRevisaoKm =
      manutencao.proximaRevisaoKm ??
      (intervalo ? manutencao.quilometragem + intervalo.km : null);

    return res.status(200).json({
      veiculoId,
      modelo: veiculo.modelo,
      quilometragemAtual: veiculo.quilometragem,
      ultimaManutencao: manutencao,
      proximaRevisaoKm,
      quilometrosRestantes:
        proximaRevisaoKm !== null
          ? proximaRevisaoKm - veiculo.quilometragem
          : null
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// CONSULTAR SITUAÇÃO DAS MANUTENÇÕES
// ======================================

export async function buscarSituacaoVeiculo(req, res, next) {
  try {
    const veiculoId = Number(req.params.id);

    if (!Number.isInteger(veiculoId) || veiculoId <= 0) {
      return res.status(400).json({
        erro: 'ID do veículo inválido.'
      });
    }

    const veiculo = await prisma.veiculo.findUnique({
      where: { id: veiculoId },
      include: {
        manutencoes: {
          orderBy: { data: 'desc' }
        }
      }
    });

    if (!veiculo) {
      return res.status(404).json({
        erro: 'Veículo não encontrado.'
      });
    }

    const situacoes = veiculo.manutencoes.map((manutencao) => {
      const intervalo = INTERVALOS[manutencao.tipo.toLowerCase()];

      const limiteKm =
        manutencao.proximaRevisaoKm ??
        (intervalo
          ? manutencao.quilometragem + intervalo.km
          : null);

      const quilometrosRestantes =
        limiteKm !== null
          ? limiteKm - veiculo.quilometragem
          : null;

      let status = 'em_dia';

      if (quilometrosRestantes !== null) {
        if (quilometrosRestantes <= 0) {
          status = 'vencida';
        } else if (quilometrosRestantes <= 500) {
          status = 'proxima';
        }
      }

      return {
        id: manutencao.id,
        tipo: manutencao.tipo,
        data: manutencao.data,
        quilometragem: manutencao.quilometragem,
        custo: manutencao.custo,
        limiteKm,
        quilometrosRestantes,
        status
      };
    });

    return res.status(200).json({
      veiculo: {
        id: veiculo.id,
        modelo: veiculo.modelo,
        placa: veiculo.placa,
        quilometragem: veiculo.quilometragem
      },
      manutencoes: situacoes
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// ATUALIZAR MANUTENÇÃO
// ======================================

export async function atualizarManutencao(req, res, next) {
  try {
    const id = req.params.id;
    const { veiculoId, tipo, data, quilometragem, custo, proximaRevisaoKm } = req.body;

    if (veiculoId !== undefined) {
      const veiculo = await prisma.veiculo.findUnique({
        where: { id: Number(veiculoId) }
      });

      if (!veiculo) {
        return res.status(404).json({ erro: 'Veículo não encontrado.' });
      }
    }

    const manutencao = await prisma.manutencao.update({
      where: { id },
      data: {
        ...(veiculoId !== undefined && { veiculoId: Number(veiculoId) }),
        ...(tipo !== undefined && { tipo }),
        ...(data !== undefined && { data: new Date(data) }),
        ...(quilometragem !== undefined && { quilometragem: Number(quilometragem) }),
        ...(custo !== undefined && { custo: Number(custo) }),
        ...(proximaRevisaoKm !== undefined && {
          proximaRevisaoKm: proximaRevisaoKm === null ? null : Number(proximaRevisaoKm)
        })
      },
      include: { veiculo: true }
    });

    return res.status(200).json({
      mensagem: 'Manutenção atualizada com sucesso!',
      manutencao
    });
  } catch (erro) {
    next(erro);
  }
}

// ======================================
// EXCLUIR MANUTENÇÃO
// ======================================

export async function excluirManutencao(req, res, next) {
  try {
    await prisma.manutencao.delete({
      where: { id: req.params.id }
    });

    return res.status(200).json({
      mensagem: 'Manutenção excluída com sucesso!'
    });
  } catch (erro) {
    next(erro);
  }
}