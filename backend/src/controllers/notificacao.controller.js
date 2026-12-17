import prisma from '../lib/prisma.js';

// ======================================
// BUSCAR NOTIFICAÇÕES
// ======================================

export async function listarNotificacoes(req, res, next) {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const limiteCnh = new Date(hoje);
    limiteCnh.setDate(limiteCnh.getDate() + 30);

    const [veiculos, motoristas, manutencoes] = await Promise.all([
      prisma.veiculo.findMany({
        include: {
          manutencoes: {
            orderBy: { data: 'desc' }
          }
        }
      }),

      prisma.motorista.findMany({
        where: { ativo: true }
      }),

      prisma.manutencao.findMany({
        orderBy: { data: 'desc' }
      })
    ]);

    const notificacoes = [];

    // ======================================
    // ALERTAS DE MANUTENÇÃO
    // ======================================

    for (const veiculo of veiculos) {
      const ultimaPorTipo = new Map();

      for (const manutencao of veiculo.manutencoes) {
        if (!ultimaPorTipo.has(manutencao.tipo)) {
          ultimaPorTipo.set(manutencao.tipo, manutencao);
        }
      }

      for (const manutencao of ultimaPorTipo.values()) {
        const intervalos = {
          revisao: 10000,
          'troca de oleo': 5000,
          pneus: 40000,
          freios: 20000
        };

        const limiteKm =
          manutencao.proximaRevisaoKm ??
          (intervalos[manutencao.tipo.toLowerCase()]
            ? manutencao.quilometragem +
              intervalos[manutencao.tipo.toLowerCase()]
            : null);

        if (limiteKm === null) continue;

        const restante = limiteKm - veiculo.quilometragem;

        if (restante <= 0) {
          notificacoes.push({
            tipo: 'manutencao',
            prioridade: 'alerta',
            titulo: 'Manutenção vencida',
            mensagem: `O veículo ${veiculo.modelo} (${veiculo.placa}) ultrapassou o limite de manutenção.`,
            veiculoId: veiculo.id,
            manutencaoId: manutencao.id,
            quilometrosRestantes: restante
          });
        } else if (restante <= 500) {
          notificacoes.push({
            tipo: 'manutencao',
            prioridade: 'atencao',
            titulo: 'Manutenção próxima',
            mensagem: `O veículo ${veiculo.modelo} (${veiculo.placa}) está próximo da manutenção.`,
            veiculoId: veiculo.id,
            manutencaoId: manutencao.id,
            quilometrosRestantes: restante
          });
        }
      }
    }

    // ======================================
    // ALERTAS DE CNH
    // ======================================

    for (const motorista of motoristas) {
      const validade = new Date(motorista.validadeCnh);
      validade.setHours(0, 0, 0, 0);

      if (validade < hoje) {
        notificacoes.push({
          tipo: 'cnh',
          prioridade: 'alerta',
          titulo: 'CNH vencida',
          mensagem: `A CNH do motorista ${motorista.nome} está vencida.`,
          motoristaId: motorista.id
        });
      } else if (validade <= limiteCnh) {
        notificacoes.push({
          tipo: 'cnh',
          prioridade: 'atencao',
          titulo: 'CNH próxima do vencimento',
          mensagem: `A CNH do motorista ${motorista.nome} vence nos próximos 30 dias.`,
          motoristaId: motorista.id
        });
      }
    }

    // ======================================
    // ORGANIZAR POR PRIORIDADE
    // ======================================

    const ordem = {
      alerta: 1,
      atencao: 2,
      info: 3
    };

    notificacoes.sort(
      (a, b) => ordem[a.prioridade] - ordem[b.prioridade]
    );

    return res.status(200).json({
      total: notificacoes.length,
      totalAlertas: notificacoes.filter(
        (item) => item.prioridade === 'alerta'
      ).length,
      totalAtencao: notificacoes.filter(
        (item) => item.prioridade === 'atencao'
      ).length,
      notificacoes
    });
  } catch (erro) {
    next(erro);
  }
}