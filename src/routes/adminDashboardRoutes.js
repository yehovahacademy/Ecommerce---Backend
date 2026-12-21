import express from "express";
import {
    getDashboardstats
} from "../controllers/adminDashboardController.js";

import { protect } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/roleMiddleware.js";

const router = express.Router()

router.get('/stats',
    protect,
    requirePermission("dashboard:read"),
    getDashboardstats
 );

 export default router;