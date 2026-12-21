import express from "express";
import { googleAdminLogin, getAdminMe } from "../controllers/adminAuthController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Admins sign in with Google only (through Supabase Auth).
router.post("/google", googleAdminLogin);
// Old path, kept so an admin panel still calling it keeps working. Same Google-only check.
router.post("/supabase", googleAdminLogin);

router.get("/me", protect, getAdminMe);

export default router;
