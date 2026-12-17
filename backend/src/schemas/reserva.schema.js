import { z } from "zod";

export const reservaSchema = z.object({
  motoristaId: z
    .number()
    .int()
    .positive({ message: "Motorista inválido." }),

  veiculoId: z
    .number()
    .int()
    .positive({ message: "Veículo inválido." }),

  inicio: z.coerce.date({
    message: "Informe uma data inicial válida.",
  }),

  fim: z.coerce.date({
    message: "Informe uma data final válida.",
  }),

  destino: z
    .string()
    .trim()
    .optional()
    .nullable(),

  finalidade: z
    .string()
    .trim()
    .optional()
    .nullable(),

  prioridade: z
    .string()
    .trim()
    .optional()
    .nullable(),
}).refine(
  (dados) => dados.fim > dados.inicio,
  {
    message: "A data final deve ser posterior à data inicial.",
    path: ["fim"],
  }
);

export const atualizarStatusReservaSchema = z
  .object({
    status: z.enum(["pendente", "aprovado", "recusado"], {
      message: "Status inválido.",
    }),
    motivoRecusa: z.string().trim().min(3, {
      message: "O motivo deve ter pelo menos 3 caracteres.",
    }).optional().nullable(),
  })
  .refine((d) => d.status !== "recusado" || !!d.motivoRecusa, {
    message: "Informe o motivo da recusa.",
    path: ["motivoRecusa"],
  });

export const filtroReservaSchema = z.object({
  status: z
    .enum(["pendente", "aprovado", "recusado"], {
      message: "Status inválido.",
    })
    .optional(),
});
