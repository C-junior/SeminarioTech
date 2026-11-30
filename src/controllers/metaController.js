import { prisma } from "../config/prisma.js";
import { registrarAuditoria } from "../utils/auditLogger.js";
import {
  createMetaSchema,
  updateMetaSchema,
} from "../validators/metaValidator.js";

const metaInclude = {
  parametroComplexidade: true,
  plano: {
    select: {
      id: true,
      anoCompetencia: true,
      mesCompetencia: true,
      modalidade: true,
      status: true,
      servidor: {
        select: {
          id: true,
          nomeCompleto: true,
          email: true,
          matricula: true,
        },
      },
    },
  },
};

export async function criarMeta(req, res, next) {
  try {
    const data = createMetaSchema.parse(req.body);

    const [plano, parametro] = await Promise.all([
      prisma.planoTrabalho.findUnique({
        where: { id: data.planoId },
        select: { id: true },
      }),
      prisma.parametroComplexidade.findUnique({
        where: { id: data.parametroComplexidadeId },
        select: { id: true },
      }),
    ]);

    if (!plano) {
      return res.status(404).json({
        erro: "Plano de trabalho informado não encontrado.",
      });
    }

    if (!parametro) {
      return res.status(404).json({
        erro: "Parâmetro de complexidade informado não encontrado.",
      });
    }

    const meta = await prisma.metaAtividade.create({
      data: {
        planoId: data.planoId,
        parametroComplexidadeId: data.parametroComplexidadeId,
        tituloMeta: data.tituloMeta,
        descricaoEntrega: data.descricaoEntrega,
        horasEstimadas: data.horasEstimadas,
        dataPrazo: data.dataPrazo,
        statusExecucao: data.statusExecucao,
      },
      include: metaInclude,
    });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "meta_atividade",
      idRegistro: meta.id,
      acao: "CREATE",
      payload: {
        planoId: meta.planoId,
        tituloMeta: meta.tituloMeta,
      },
      ipOrigem: req.ip,
    });

    return res.status(201).json({
      mensagem: "Meta de atividade criada com sucesso.",
      meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listarMetas(req, res, next) {
  try {
    const { planoId, statusExecucao, parametroComplexidadeId } = req.query;

    const where = {};
    if (planoId) where.planoId = String(planoId);
    if (statusExecucao) where.statusExecucao = String(statusExecucao);
    if (parametroComplexidadeId) {
      where.parametroComplexidadeId = String(parametroComplexidadeId);
    }

    const metas = await prisma.metaAtividade.findMany({
      where,
      orderBy: { dataPrazo: "asc" },
      include: metaInclude,
    });

    return res.status(200).json({
      total: metas.length,
      metas,
    });
  } catch (error) {
    return next(error);
  }
}

export async function buscarMetaPorId(req, res, next) {
  try {
    const { id } = req.params;

    const meta = await prisma.metaAtividade.findUnique({
      where: { id },
      include: metaInclude,
    });

    if (!meta) {
      return res.status(404).json({
        erro: "Meta de atividade não encontrada.",
      });
    }

    return res.status(200).json({ meta });
  } catch (error) {
    return next(error);
  }
}

export async function atualizarMeta(req, res, next) {
  try {
    const { id } = req.params;
    const data = updateMetaSchema.parse(req.body);

    const existente = await prisma.metaAtividade.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existente) {
      return res.status(404).json({
        erro: "Meta de atividade não encontrada.",
      });
    }

    if (data.parametroComplexidadeId) {
      const parametro = await prisma.parametroComplexidade.findUnique({
        where: { id: data.parametroComplexidadeId },
        select: { id: true },
      });
      if (!parametro) {
        return res.status(404).json({
          erro: "Parâmetro de complexidade informado não encontrado.",
        });
      }
    }

    const meta = await prisma.metaAtividade.update({
      where: { id },
      data,
      include: metaInclude,
    });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "meta_atividade",
      idRegistro: meta.id,
      acao: "UPDATE",
      payload: data,
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem: "Meta de atividade atualizada com sucesso.",
      meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function excluirMeta(req, res, next) {
  try {
    const { id } = req.params;

    const existente = await prisma.metaAtividade.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existente) {
      return res.status(404).json({
        erro: "Meta de atividade não encontrada.",
      });
    }

    await prisma.metaAtividade.delete({ where: { id } });

    await registrarAuditoria({
      usuarioId: req.user.id,
      entidadeAfetada: "meta_atividade",
      idRegistro: id,
      acao: "DELETE",
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem: "Meta de atividade excluída com sucesso.",
    });
  } catch (error) {
    return next(error);
  }
}
