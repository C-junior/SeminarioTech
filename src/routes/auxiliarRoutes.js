import { Router } from "express";
import {
  listarParametrosComplexidade,
  listarServidores,
  listarUnidades,
} from "../controllers/auxiliarController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const auxiliarRoutes = Router();

auxiliarRoutes.get("/unidades", authMiddleware, listarUnidades);
auxiliarRoutes.get(
  "/parametros-complexidade",
  authMiddleware,
  listarParametrosComplexidade
);
auxiliarRoutes.get("/servidores", authMiddleware, listarServidores);

export { auxiliarRoutes };
