import express from "express";
import {
    listAdmins,
    addAdmin,
    updateAdminRole,
    removeAdmin,
} from "../controllers/adminUserController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, requirePermission("admins:manage"));

router.get("/", listAdmins);
router.post("/", addAdmin);
router.patch("/:id", updateAdminRole);
router.delete("/:id", removeAdmin);

export default router;
