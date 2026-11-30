import { prisma } from "../config/prisma.js";
import { registrarAuditoria } from "../utils/auditLogger.js";
import {
  clonePlanoSchema,
  createPlanoSchema,
  updatePlanoSchema,
} from "../validators/planoValidator.js";

const servidorResumoSelect = {
  id: true,
  nomeCompleto: true,
  email: true,
  matricula: true,
  cargoFuncao: true,
  perfilRbac: true,
};

const planoInclude = {
  servidor: { select: servidorResumoSelect },
  chefia: { select: servidorResumoSelect },
  metas: {
    orderBy: { dataPrazo: "asc" },
    include: {
      parametroComplexidade: true,
    },
  },
};

export async function criarPlano(req, res, next) {
  try {
    const data = createPlanoSchema.parse(req.body);
    const chefiaId = data.chefiaId || req.user.id;

    const [servidor, chefia] = await Promise.all([
      prisma.servidor.findUnique({
        where: { id: data.servidorId },
        select: { id: true },
      }),
      prisma.servidor.findUnique({
        where: { id: chefiaId },
        select: { id: true },
      }),
    ]);

    if (!servidor) {
      return res.status(404).json({
        erro: "Servidor informado não encontrado.",
      });
    }

    if (!chefia) {
      return res.status(404).json({
        erro: "Chefia informada não encontrada.",
      });
    }

    const agora = new Date();
    const plano = await prisma.planoTrabalho.create({
      data: {
        servidorId: data.servidorId,
        chefiaId,
        anoCompetencia: data.anoCompetencia,
        mesCompetencia: data.mesCompetencia,
        versao: data.versao,
        modalidade: data.modalidade,
        horasPresenciais: data.horasPresenciais,
        horasTeletrabalho: data.horasTeletrabalho,
        status: data.status,
        aceiteServidorEm: data.aceiteServidor ? agora : null,
        aceiteChefiaEm: data.aceiteChefia ? agora : null,
      },
      include: planoInclude,
    });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "plano_trabalho",
      idRegistro: plano.id,
      acao: "CREATE",
      payload: {
        servidorId: plano.servidorId,
        anoCompetencia: plano.anoCompetencia,
        mesCompetencia: plano.mesCompetencia,
      },
      ipOrigem: req.ip,
    });

    return res.status(201).json({
      mensagem: "Plano de trabalho criado com sucesso.",
      plano,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listarPlanos(req, res, next) {
  try {
    const { servidorId, anoCompetencia, mesCompetencia, status } = req.query;

    const where = {};
    if (servidorId) where.servidorId = String(servidorId);
    if (anoCompetencia) where.anoCompetencia = Number(anoCompetencia);
    if (mesCompetencia) where.mesCompetencia = Number(mesCompetencia);
    if (status) where.status = String(status);

    const planos = await prisma.planoTrabalho.findMany({
      where,
      orderBy: [
        { anoCompetencia: "desc" },
        { mesCompetencia: "desc" },
        { versao: "desc" },
      ],
      include: planoInclude,
    });

    return res.status(200).json({
      total: planos.length,
      planos,
    });
  } catch (error) {
    return next(error);
  }
}

export async function buscarPlanoPorId(req, res, next) {
  try {
    const { id } = req.params;

    const plano = await prisma.planoTrabalho.findUnique({
      where: { id },
      include: planoInclude,
    });

    if (!plano) {
      return res.status(404).json({
        erro: "Plano de trabalho não encontrado.",
      });
    }

    return res.status(200).json({ plano });
  } catch (error) {
    return next(error);
  }
}

export async function atualizarPlano(req, res, next) {
  try {
    const { id } = req.params;
    const data = updatePlanoSchema.parse(req.body);

    const existente = await prisma.planoTrabalho.findUnique({
      where: { id },
    });

    if (!existente) {
      return res.status(404).json({
        erro: "Plano de trabalho não encontrado.",
      });
    }

    const horasPresenciais =
      data.horasPresenciais !== undefined
        ? data.horasPresenciais
        : existente.horasPresenciais;
    const horasTeletrabalho =
      data.horasTeletrabalho !== undefined
        ? data.horasTeletrabalho
        : existente.horasTeletrabalho;

    if (horasPresenciais + horasTeletrabalho <= 0) {
      return res.status(400).json({
        erro: "A soma de horas presenciais e de teletrabalho deve ser maior que zero.",
      });
    }

    const agora = new Date();
    const updateData = {
      ...(data.anoCompetencia !== undefined && {
        anoCompetencia: data.anoCompetencia,
      }),
      ...(data.mesCompetencia !== undefined && {
        mesCompetencia: data.mesCompetencia,
      }),
      ...(data.modalidade !== undefined && { modalidade: data.modalidade }),
      ...(data.horasPresenciais !== undefined && {
        horasPresenciais: data.horasPresenciais,
      }),
      ...(data.horasTeletrabalho !== undefined && {
        horasTeletrabalho: data.horasTeletrabalho,
      }),
      ...(data.status !== undefined && { status: data.status }),
    };

    if (data.aceiteServidor !== undefined) {
      updateData.aceiteServidorEm = data.aceiteServidor ? agora : null;
    }
    if (data.aceiteChefia !== undefined) {
      updateData.aceiteChefiaEm = data.aceiteChefia ? agora : null;
    }

    const plano = await prisma.planoTrabalho.update({
      where: { id },
      data: updateData,
      include: planoInclude,
    });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "plano_trabalho",
      idRegistro: plano.id,
      acao: "UPDATE",
      payload: updateData,
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem: "Plano de trabalho atualizado com sucesso.",
      plano,
    });
  } catch (error) {
    return next(error);
  }
}

export async function excluirPlano(req, res, next) {
  try {
    const { id } = req.params;

    const existente = await prisma.planoTrabalho.findUnique({
      where: { id },
      include: { avaliacao: { select: { id: true } } },
    });

    if (!existente) {
      return res.status(404).json({
        erro: "Plano de trabalho não encontrado.",
      });
    }

    if (existente.avaliacao) {
      return res.status(409).json({
        erro: "Não é possível excluir um plano que já possui avaliação mensal vinculada.",
      });
    }

    await prisma.planoTrabalho.delete({ where: { id } });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "plano_trabalho",
      idRegistro: id,
      acao: "DELETE",
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem: "Plano de trabalho excluído com sucesso.",
    });
  } catch (error) {
    return next(error);
  }
}

export async function clonarPlano(req, res, next) {
  try {
    const { id } = req.params;
    const { anoCompetencia, mesCompetencia } = clonePlanoSchema.parse(req.body);

    const original = await prisma.planoTrabalho.findUnique({
      where: { id },
      include: { metas: true },
    });

    if (!original) {
      return res.status(404).json({
        erro: "Plano de trabalho de origem não encontrado.",
      });
    }

    const jaExiste = await prisma.planoTrabalho.findFirst({
      where: {
        servidorId: original.servidorId,
        anoCompetencia,
        mesCompetencia,
        versao: 1,
      },
      select: { id: true },
    });

    if (jaExiste) {
      return res.status(409).json({
        erro: "Já existe um plano cadastrado para este servidor na competência informada.",
      });
    }

    const planoClonado = await prisma.planoTrabalho.create({
      data: {
        servidorId: original.servidorId,
        chefiaId: req.user.id,
        planoOrigemCloneId: original.id,
        anoCompetencia,
        mesCompetencia,
        versao: 1,
        modalidade: original.modalidade,
        horasPresenciais: original.horasPresenciais,
        horasTeletrabalho: original.horasTeletrabalho,
        status: "RASCUNHO",
        metas: {
          create: original.metas.map((meta) => ({
            parametroComplexidadeId: meta.parametroComplexidadeId,
            tituloMeta: meta.tituloMeta,
            descricaoEntrega: meta.descricaoEntrega,
            horasEstimadas: meta.horasEstimadas,
            dataPrazo: new Date(
              Date.UTC(anoCompetencia, mesCompetencia - 1, 25, 23, 59, 59)
            ),
            statusExecucao: "A_FAZER",
          })),
        },
      },
      include: planoInclude,
    });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "plano_trabalho",
      idRegistro: planoClonado.id,
      acao: "CLONE",
      payload: {
        planoOrigemCloneId: original.id,
        anoCompetencia,
        mesCompetencia,
      },
      ipOrigem: req.ip,
    });

    return res.status(201).json({
      mensagem: "Plano de trabalho clonado com sucesso.",
      plano: planoClonado,
    });
  } catch (error) {
    return next(error);
  }
}
