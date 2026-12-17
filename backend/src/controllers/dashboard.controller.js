
import prisma from '../lib/prisma.js';

// ======================================
// RESUMO DO DASHBOARD
// ======================================

export async function buscarDashboard(req, res, next) {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const inicioMes = new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      1
    );

    const [
      totalVeiculos,
      veiculosDisponiveis,
      totalMotoristas,
      reservas,
      manutencoes
    ] = await Promise.all([
      prisma.veiculo.count(),

      prisma.veiculo.count({
        where: { status: 'disponivel' }
      }),

      prisma.motorista.count({
        where: { ativo: true }
      }),

      prisma.reserva.findMany({
        include: {
          motorista: {
            select: { nome: true }
          },
          veiculo: {
            select: { modelo: true, placa: true }
          }
        },
        orderBy: { inicio: 'desc' }
      }),

      prisma.manutencao.findMany({
        where: {
          data: { gte: inicioMes }
        }
      })
    ]);

    // Reservas que ainda estão em andamento ou são futuras.
    const reservasAtivas = reservas.filter((reserva) => {
      return (
        reserva.status === 'aprovado' &&
        reserva.fim >= hoje
      );
    });

    // Reservas pendentes de aprovação.
    const reservasPendentes = reservas.filter(
      (reserva) => reserva.status === 'pendente'
    );

    // Somar custos de manutenção do mês.
    const custoManutencao = manutencoes.reduce(
      (total, manutencao) => total + Number(manutencao.custo),
      0
    );

    // Calcular quilometragem média dos veículos.
    const veiculos = await prisma.veiculo.findMany({
      select: { quilometragem: true }
    });

    const quilometragemMedia = veiculos.length
      ? Math.round(
          veiculos.reduce(
            (total, veiculo) => total + veiculo.quilometragem,
            0
          ) / veiculos.length
        )
      : 0;

    return res.status(200).json({
      resumo: {
        totalVeiculos,
        veiculosDisponiveis,
        totalMotoristas,
        totalReservas: reservas.length,
        reservasAtivas: reservasAtivas.length,
        reservasPendentes: reservasPendentes.length,
        custoManutencaoMes: custoManutencao,
        quilometragemMedia
      },

      reservasAtivas,
      reservasPendentes,
      manutencoesRecentes: manutencoes
    });
  } catch (erro) {
    next(erro);
  }
}
