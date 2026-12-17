import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string({ message: "Informe o e-mail." })
    .trim()
    .email({ message: "Informe um e-mail válido." })
    .toLowerCase(),

  senha: z
    .string({ message: "Informe a senha." })
    .min(1, { message: "Informe a senha." }),
});
