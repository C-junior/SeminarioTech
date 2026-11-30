import { prisma } from "../config/prisma.js";

/**
 * Registra um evento na trilha append-only de auditoria sem interromper a operação principal.
 */
export async function registrarAuditoria({
  usuarioId = null,
  entidadeAfetada,
  idRegistro = null,
  acao,
  payload = null,
  ipOrigem = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        usuarioId,
        entidadeAfetada,
        idRegistro,
        acao,
        payloadJson: payload ? JSON.stringify(payload) : null,
        ipOrigem,
      },
    });
  } catch (error) {
    console.error("Falha secundária ao gravar audit_log:", error.message);
  }
}
