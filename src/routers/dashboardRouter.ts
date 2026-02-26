import { Router } from "express";
import { getDashboardStats, getSocietyExploreKos } from "../controllers/dashboardController";
import { verifyToken } from "../middlewares/authorization";

const router = Router();

// Dashboard route untuk owner & society (role dibaca dari token)
router.get("/", verifyToken, getDashboardStats);

// Route untuk society explore kos
router.get("/explore", verifyToken, getSocietyExploreKos);

export default router;
