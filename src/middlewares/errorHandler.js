import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

/**
 * Middleware global para padronizar respostas de erro de validação, Prisma e exceções inesperadas.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      erro: "Dados de entrada inválidos.",
      detalhes: err.issues.map((issue) => ({
        campo: issue.path.join(".") || "body",
        mensagem: issue.message,
      })),
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      erro: "JSON malformado no corpo da requisição.",
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({
        erro: "Registro duplicado: já existe um item com os valores únicos informados.",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        erro: "Registro não encontrado.",
      });
    }
    if (err.code === "P2003") {
      return res.status(400).json({
        erro: "Referência inválida: o registro relacionado informado não existe.",
      });
    }
  }

  console.error("Erro interno não tratado:", err);
  return res.status(500).json({
    erro: "Erro interno do servidor.",
  });
}
