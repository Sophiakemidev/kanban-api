import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Mínimo de 2 caracteres.").max(80),
  email: z.email("Email inválido.").transform((email) => email.toLowerCase()),
  password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres.").max(72),
});

export const loginSchema = z.object({
  email: z.email("Email inválido.").transform((email) => email.toLowerCase()),
  password: z.string().min(1, "Informe a senha."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
