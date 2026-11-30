import { Router } from "express";
import {
  listarParametrosComplexidade,
  listarServidores,
  listarUnidades,
} from "../controllers/auxiliarController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const auxiliarRoutes = Router();

auxiliarRoutes.use(authMiddleware);

auxiliarRoutes.get("/unidades", listarUnidades);
auxiliarRoutes.get("/parametros-complexidade", listarParametrosComplexidade);
auxiliarRoutes.get("/servidores", listarServidores);

export { auxiliarRoutes };
