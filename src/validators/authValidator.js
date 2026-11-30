import { z } from "zod";

export const PERFIS_RBAC = [
  "SERVIDOR",
  "CHEFIA_IMEDIATA",
  "CHEFIA_MEDIATA",
  "GESTOR_ESTRATEGICO",
];

export const registerSchema = z.object({
  nomeCompleto: z
    .string({ required_error: "O nome completo é obrigatório." })
    .trim()
    .min(3, "O nome completo deve ter ao menos 3 caracteres."),
  email: z
    .string({ required_error: "O e-mail é obrigatório." })
    .trim()
    .toLowerCase()
    .email("Formato de e-mail inválido."),
  senha: z
    .string({ required_error: "A senha é obrigatória." })
    .min(6, "A senha deve ter no mínimo 6 caracteres."),
  cpf: z
    .string()
    .trim()
    .regex(/^\d{11}$/, "O CPF deve conter exatamente 11 dígitos numéricos.")
    .optional(),
  matricula: z
    .string()
    .trim()
    .min(2, "A matrícula deve ter ao menos 2 caracteres.")
    .optional(),
  cargoFuncao: z
    .string()
    .trim()
    .min(2, "O cargo/função deve ter ao menos 2 caracteres.")
    .optional(),
  perfilRbac: z.enum(PERFIS_RBAC).optional().default("SERVIDOR"),
  emTeletrabalho: z.boolean().optional().default(true),
  unidadeId: z.string().uuid("unidadeId deve ser um UUID válido.").optional(),
  chefiaImediataId: z
    .string()
    .uuid("chefiaImediataId deve ser um UUID válido.")
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: "O e-mail é obrigatório." })
    .trim()
    .toLowerCase()
    .email("Formato de e-mail inválido."),
  senha: z
    .string({ required_error: "A senha é obrigatória." })
    .min(1, "A senha é obrigatória."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: "O e-mail é obrigatório." })
    .trim()
    .toLowerCase()
    .email("Formato de e-mail inválido."),
});

export const resetPasswordSchema = z.object({
  token: z
    .string({ required_error: "O token de recuperação é obrigatório." })
    .trim()
    .min(10, "Token de recuperação inválido."),
  novaSenha: z
    .string({ required_error: "A nova senha é obrigatória." })
    .min(6, "A nova senha deve ter no mínimo 6 caracteres."),
});
