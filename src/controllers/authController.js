import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { registrarAuditoria } from "../utils/auditLogger.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";

const servidorPublicSelect = {
  id: true,
  nomeCompleto: true,
  email: true,
  cpf: true,
  matricula: true,
  cargoFuncao: true,
  perfilRbac: true,
  emTeletrabalho: true,
  unidadeId: true,
  chefiaImediataId: true,
  criadoEm: true,
  atualizadoEm: true,
};

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);

    const existente = await prisma.servidor.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existente) {
      return res.status(409).json({
        erro: "Já existe um usuário cadastrado com este e-mail.",
      });
    }

    if (data.unidadeId) {
      const unidade = await prisma.unidadeLotacao.findUnique({
        where: { id: data.unidadeId },
        select: { id: true },
      });
      if (!unidade) {
        return res.status(404).json({
          erro: "Unidade de lotação informada não encontrada.",
        });
      }
    }

    if (data.chefiaImediataId) {
      const chefia = await prisma.servidor.findUnique({
        where: { id: data.chefiaImediataId },
        select: { id: true },
      });
      if (!chefia) {
        return res.status(404).json({
          erro: "Chefia imediata informada não encontrada.",
        });
      }
    }

    const senhaHash = await bcrypt.hash(data.senha, 10);

    const usuario = await prisma.servidor.create({
      data: {
        nomeCompleto: data.nomeCompleto,
        email: data.email,
        senhaHash,
        cpf: data.cpf,
        matricula: data.matricula,
        cargoFuncao: data.cargoFuncao || "Analista de Sistemas",
        perfilRbac: data.perfilRbac,
        emTeletrabalho: data.emTeletrabalho,
        unidadeId: data.unidadeId,
        chefiaImediataId: data.chefiaImediataId,
      },
      select: servidorPublicSelect,
    });

    await registrarAuditoria({
      usuarioId: usuario.id,
      entidadeAfetada: "servidor",
      idRegistro: usuario.id,
      acao: "REGISTER",
      payload: { email: usuario.email, perfilRbac: usuario.perfilRbac },
      ipOrigem: req.ip,
    });

    return res.status(201).json({
      mensagem: "Usuário cadastrado com sucesso.",
      usuario,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, senha } = loginSchema.parse(req.body);

    const servidor = await prisma.servidor.findUnique({
      where: { email },
    });

    if (!servidor) {
      return res.status(401).json({
        erro: "E-mail ou senha inválidos.",
      });
    }

    const senhaValida = await bcrypt.compare(senha, servidor.senhaHash);

    if (!senhaValida) {
      return res.status(401).json({
        erro: "E-mail ou senha inválidos.",
      });
    }

    const token = jwt.sign(
      {
        sub: servidor.id,
        email: servidor.email,
        perfilRbac: servidor.perfilRbac,
        nomeCompleto: servidor.nomeCompleto,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    await registrarAuditoria({
      usuarioId: servidor.id,
      entidadeAfetada: "servidor",
      idRegistro: servidor.id,
      acao: "LOGIN",
      payload: { email: servidor.email },
      ipOrigem: req.ip,
    });

    const { senhaHash: _omit, ...usuarioPublico } = servidor;

    return res.status(200).json({
      mensagem: "Login realizado com sucesso.",
      token,
      usuario: usuarioPublico,
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);

    const servidor = await prisma.servidor.findUnique({
      where: { email },
      select: { id: true, email: true, nomeCompleto: true },
    });

    if (!servidor) {
      return res.status(404).json({
        erro: "Usuário não encontrado para o e-mail informado.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiraEm = new Date(
      Date.now() + env.resetTokenExpiresMinutes * 60 * 1000
    );

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { servidorId: servidor.id, usado: false },
        data: { usado: true, usadoEm: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          servidorId: servidor.id,
          token,
          expiraEm,
        },
      }),
    ]);

    console.log(
      `[RECUPERAÇÃO DE SENHA] E-mail: ${servidor.email} | Token: ${token} | Expira em: ${expiraEm.toISOString()}`
    );

    await registrarAuditoria({
      usuarioId: servidor.id,
      entidadeAfetada: "password_reset_token",
      idRegistro: servidor.id,
      acao: "FORGOT_PASSWORD",
      payload: { email: servidor.email, expiraEm: expiraEm.toISOString() },
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem:
        "Token de recuperação gerado com sucesso. Utilize-o na rota POST /auth/reset-password antes do vencimento.",
      token,
      expiraEm,
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, novaSenha } = resetPasswordSchema.parse(req.body);

    const registroToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!registroToken) {
      return res.status(400).json({
        erro: "Token de recuperação inválido.",
      });
    }

    if (registroToken.usado) {
      return res.status(400).json({
        erro: "Este token de recuperação já foi utilizado.",
      });
    }

    if (registroToken.expiraEm <= new Date()) {
      return res.status(400).json({
        erro: "Token de recuperação expirado. Solicite um novo código.",
      });
    }

    const novaSenhaHash = await bcrypt.hash(novaSenha, 10);
    const agora = new Date();

    await prisma.$transaction([
      prisma.servidor.update({
        where: { id: registroToken.servidorId },
        data: { senhaHash: novaSenhaHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: registroToken.id },
        data: { usado: true, usadoEm: agora },
      }),
    ]);

    await registrarAuditoria({
      usuarioId: registroToken.servidorId,
      entidadeAfetada: "servidor",
      idRegistro: registroToken.servidorId,
      acao: "RESET_PASSWORD",
      payload: { tokenId: registroToken.id },
      ipOrigem: req.ip,
    });

    return res.status(200).json({
      mensagem: "Senha redefinida com sucesso.",
    });
  } catch (error) {
    return next(error);
  }
}
