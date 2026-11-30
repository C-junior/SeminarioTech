import { z } from "zod";

export const MODALIDADES_PLANO = ["PARCIAL", "INTEGRAL"];
export const STATUS_PLANO = ["RASCUNHO", "ATIVO", "ENCERRADO"];

export const createPlanoSchema = z
  .object({
    servidorId: z
      .string({ required_error: "servidorId é obrigatório." })
      .uuid("servidorId deve ser um UUID válido."),
    chefiaId: z
      .string()
      .uuid("chefiaId deve ser um UUID válido.")
      .optional(),
    anoCompetencia: z
      .number({ required_error: "anoCompetencia é obrigatório." })
      .int("anoCompetencia deve ser um número inteiro.")
      .min(2020, "anoCompetencia deve ser maior ou igual a 2020.")
      .max(2100, "anoCompetencia deve ser menor ou igual a 2100."),
    mesCompetencia: z
      .number({ required_error: "mesCompetencia é obrigatório." })
      .int("mesCompetencia deve ser um número inteiro.")
      .min(1, "mesCompetencia deve estar entre 1 e 12.")
      .max(12, "mesCompetencia deve estar entre 1 e 12."),
    versao: z.number().int().min(1).optional().default(1),
    modalidade: z.enum(MODALIDADES_PLANO, {
      required_error: "modalidade é obrigatória (PARCIAL ou INTEGRAL).",
    }),
    horasPresenciais: z
      .number()
      .min(0, "horasPresenciais não pode ser negativa.")
      .optional()
      .default(0),
    horasTeletrabalho: z
      .number({ required_error: "horasTeletrabalho é obrigatória." })
      .min(0, "horasTeletrabalho não pode ser negativa."),
    status: z.enum(STATUS_PLANO).optional().default("RASCUNHO"),
    aceiteServidor: z.boolean().optional(),
    aceiteChefia: z.boolean().optional(),
  })
  .refine((data) => data.horasPresenciais + data.horasTeletrabalho > 0, {
    message: "A soma de horas presenciais e de teletrabalho deve ser maior que zero.",
    path: ["horasTeletrabalho"],
  });

export const updatePlanoSchema = z
  .object({
    anoCompetencia: z.number().int().min(2020).max(2100).optional(),
    mesCompetencia: z.number().int().min(1).max(12).optional(),
    modalidade: z.enum(MODALIDADES_PLANO).optional(),
    horasPresenciais: z.number().min(0).optional(),
    horasTeletrabalho: z.number().min(0).optional(),
    status: z.enum(STATUS_PLANO).optional(),
    aceiteServidor: z.boolean().optional(),
    aceiteChefia: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualização.",
  });

export const clonePlanoSchema = z.object({
  anoCompetencia: z
    .number({ required_error: "anoCompetencia é obrigatório." })
    .int()
    .min(2020)
    .max(2100),
  mesCompetencia: z
    .number({ required_error: "mesCompetencia é obrigatório." })
    .int()
    .min(1)
    .max(12),
});
