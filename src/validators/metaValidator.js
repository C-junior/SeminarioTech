import { z } from "zod";

export const STATUS_EXECUCAO_META = [
  "A_FAZER",
  "EM_ANDAMENTO",
  "CONCLUIDA",
  "ATRASADA",
];

export const createMetaSchema = z.object({
  planoId: z
    .string({ required_error: "planoId é obrigatório." })
    .uuid("planoId deve ser um UUID válido."),
  parametroComplexidadeId: z
    .string({ required_error: "parametroComplexidadeId é obrigatório." })
    .uuid("parametroComplexidadeId deve ser um UUID válido."),
  tituloMeta: z
    .string({ required_error: "tituloMeta é obrigatório." })
    .trim()
    .min(3, "tituloMeta deve ter ao menos 3 caracteres.")
    .max(180, "tituloMeta deve ter no máximo 180 caracteres."),
  descricaoEntrega: z
    .string({ required_error: "descricaoEntrega é obrigatória." })
    .trim()
    .min(5, "descricaoEntrega deve ter ao menos 5 caracteres."),
  horasEstimadas: z
    .number({ required_error: "horasEstimadas é obrigatório." })
    .positive("horasEstimadas deve ser maior que zero."),
  dataPrazo: z.coerce.date({
    required_error: "dataPrazo é obrigatória.",
    invalid_type_error: "dataPrazo deve ser uma data válida (ex.: 2026-11-25).",
  }),
  statusExecucao: z.enum(STATUS_EXECUCAO_META).optional().default("A_FAZER"),
});

export const updateMetaSchema = z
  .object({
    parametroComplexidadeId: z
      .string()
      .uuid("parametroComplexidadeId deve ser um UUID válido.")
      .optional(),
    tituloMeta: z.string().trim().min(3).max(180).optional(),
    descricaoEntrega: z.string().trim().min(5).optional(),
    horasEstimadas: z.number().positive().optional(),
    dataPrazo: z.coerce
      .date({ invalid_type_error: "dataPrazo deve ser uma data válida." })
      .optional(),
    statusExecucao: z.enum(STATUS_EXECUCAO_META).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualização.",
  });
