import { Router } from "express";
import { authRoutes } from "./authRoutes.js";
import { auxiliarRoutes } from "./auxiliarRoutes.js";
import { metaRoutes } from "./metaRoutes.js";
import { planoRoutes } from "./planoRoutes.js";

const routes = Router();

routes.get("/health", (_req, res) => {
  return res.status(200).json({
    status: "ok",
    servico: "SGT-TO API — Sistema de Gestão do Teletrabalho",
    timestamp: new Date().toISOString(),
  });
});

routes.use("/auth", authRoutes);
routes.use("/planos", planoRoutes);
routes.use("/metas", metaRoutes);
routes.use("/", auxiliarRoutes);

export { routes };
