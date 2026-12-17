
import { z } from "zod";

export const veiculoSchema = z.object({
  marca: z
    .string()
    .trim()
    .min(2, { message: "A marca deve ter pelo menos 2 caracteres." })
    .optional()
    .nullable(),

  modelo: z
    .string()
    .trim()
    .min(3, { message: "O modelo deve ter ao menos 3 caracteres." }),

  placa: z
    .string()
    .trim()
    .transform((valor) => valor.toUpperCase())
    .refine((valor) => /^[A-Z0-9]{7}$/.test(valor), {
      message: "A placa deve conter 7 letras ou números.",
    }),

  ano: z
    .number({ message: "O ano deve ser um número." })
    .int({ message: "O ano deve ser inteiro." })
    .positive({ message: "O ano deve ser positivo." }),

  combustivel: z
    .string()
    .trim()
    .optional()
    .nullable(),

   quilometragem: z
    .number({ message: "A quilometragem deve ser um número." })
    .int({ message: "A quilometragem deve ser um número inteiro." })
    .min(0, { message: "A quilometragem não pode ser negativa." })
    .optional(),
   //mudei para evitar zerar a quilometragem caso não seja informada, pois o valor padrão é 0.
  status: z
    .enum(["disponivel", "reservado", "em_manutencao", "indisponivel"], {
      message: "Status inválido.",
    })
    .optional(),
});

export const atualizarVeiculoSchema = veiculoSchema
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: "Informe pelo menos um campo para atualizar.",
  });

export const filtroVeiculoSchema = z.object({
  status: z
    .enum(["disponivel", "reservado", "em_manutencao", "indisponivel"], {
      message: "Status inválido.",
    })
    .optional(),
});
