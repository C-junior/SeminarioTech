import { prisma } from "../config/prisma.js";

export async function listarUnidades(_req, res, next) {
  try {
    const unidades = await prisma.unidadeLotacao.findMany({
      orderBy: { sigla: "asc" },
    });
    return res.status(200).json({
      total: unidades.length,
      unidades,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listarParametrosComplexidade(_req, res, next) {
  try {
    const parametros = await prisma.parametroComplexidade.findMany({
      where: { ativo: true },
      orderBy: { horasMin: "asc" },
    });
    return res.status(200).json({
      total: parametros.length,
      parametros,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listarServidores(_req, res, next) {
  try {
    const servidores = await prisma.servidor.findMany({
      orderBy: { nomeCompleto: "asc" },
      select: {
        id: true,
        nomeCompleto: true,
        email: true,
        matricula: true,
        cargoFuncao: true,
        perfilRbac: true,
        emTeletrabalho: true,
        unidade: {
          select: {
            id: true,
            sigla: true,
            nomeOrgao: true,
          },
        },
      },
    });
    return res.status(200).json({
      total: servidores.length,
      servidores,
    });
  } catch (error) {
    return next(error);
  }
}
