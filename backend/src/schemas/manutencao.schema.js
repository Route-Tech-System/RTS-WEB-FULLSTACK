import { z } from "zod";

export const manutencaoSchema = z.object({
  veiculoId: z
    .number()
    .int()
    .positive({ message: "Informe um veículo válido." }),

  tipo: z.enum(["preventiva", "corretiva"], {
    message: "O tipo de manutenção deve ser preventiva ou corretiva.",
  }),

  data: z.coerce.date({
    message: "Informe uma data válida.",
  }),

  quilometragem: z
    .number()
    .int()
    .min(0, { message: "A quilometragem não pode ser negativa." }),

  custo: z
    .number()
    .min(0, { message: "O custo não pode ser negativo." }),

  proximaRevisaoKm: z
    .number()
    .int()
    .positive({ message: "A próxima revisão deve ser maior que zero." })
    .optional()
    .nullable(),
});

export const atualizarManutencaoSchema = manutencaoSchema
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: "Informe pelo menos um campo para atualizar.",
  });