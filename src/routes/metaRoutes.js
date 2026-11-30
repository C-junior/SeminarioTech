import { Router } from "express";
import {
  atualizarMeta,
  buscarMetaPorId,
  criarMeta,
  excluirMeta,
  listarMetas,
} from "../controllers/metaController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const metaRoutes = Router();

metaRoutes.use(authMiddleware);

metaRoutes.post("/", criarMeta);
metaRoutes.get("/", listarMetas);
metaRoutes.get("/:id", buscarMetaPorId);
metaRoutes.put("/:id", atualizarMeta);
metaRoutes.delete("/:id", excluirMeta);

export { metaRoutes };
