import { z } from "zod";

export const motoristaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, { message: "O nome deve ter pelo menos 3 caracteres." }),

  matricula: z
    .string()
    .trim()
    .optional()
    .nullable(),

  cnh: z
    .string()
    .regex(/^\d{11}$/, {
      message: "A CNH deve conter 11 números.",
    }),

  categoriaCnh: z
    .string()
    .min(1, { message: "Informe a categoria da CNH." }),

  validadeCnh: z.coerce.date({
    message: "Informe uma data de validade válida.",
  }),

  email: z
    .string()
    .trim()
    .email({ message: "Informe um e-mail válido." })
    .toLowerCase(),

  telefone: z
    .string()
    .trim()
    .optional()
    .nullable(),

  senha: z
    .string()
    .min(8, { message: "A senha deve ter pelo menos 8 caracteres." }),
});

export const atualizarMotoristaSchema = motoristaSchema
  .partial()
  .extend({
    ativo: z.boolean().optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, {
    message: "Informe pelo menos um campo para atualizar.",
  });