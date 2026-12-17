import { z } from "zod";

export const gestorSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, { message: "O nome deve ter pelo menos 3 caracteres." }),

  email: z
    .string()
    .trim()
    .email({ message: "Informe um e-mail válido." })
    .toLowerCase(),

  senha: z
    .string()
    .min(8, { message: "A senha deve ter pelo menos 8 caracteres." }),
});

export const atualizarGestorSchema = gestorSchema
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: "Informe pelo menos um campo para atualizar.",
  });