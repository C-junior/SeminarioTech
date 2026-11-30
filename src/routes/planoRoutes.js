import { Router } from "express";
import {
  atualizarPlano,
  buscarPlanoPorId,
  clonarPlano,
  criarPlano,
  excluirPlano,
  listarPlanos,
} from "../controllers/planoController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRoles } from "../middlewares/roleMiddleware.js";

const planoRoutes = Router();

planoRoutes.use(authMiddleware);

planoRoutes.get("/", listarPlanos);
planoRoutes.get("/:id", buscarPlanoPorId);

planoRoutes.post(
  "/",
  requireRoles("CHEFIA_IMEDIATA", "GESTOR_ESTRATEGICO"),
  criarPlano
);
planoRoutes.put(
  "/:id",
  requireRoles("CHEFIA_IMEDIATA", "GESTOR_ESTRATEGICO"),
  atualizarPlano
);
planoRoutes.delete(
  "/:id",
  requireRoles("CHEFIA_IMEDIATA", "GESTOR_ESTRATEGICO"),
  excluirPlano
);
planoRoutes.post(
  "/:id/clonar",
  requireRoles("CHEFIA_IMEDIATA", "GESTOR_ESTRATEGICO"),
  clonarPlano
);

export { planoRoutes };
