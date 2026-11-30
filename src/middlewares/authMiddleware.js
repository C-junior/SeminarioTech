import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

/**
 * Valida o token JWT enviado no cabeçalho Authorization (Bearer <token>).
 */
export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      erro: "Token de autenticação ausente ou malformado.",
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      erro: "Token de autenticação ausente.",
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      perfilRbac: decoded.perfilRbac,
      nomeCompleto: decoded.nomeCompleto,
    };
    return next();
  } catch {
    return res.status(401).json({
      erro: "Token inválido ou expirado.",
    });
  }
}
