import express from "express";
import { googleAdminLogin } from "../controllers/adminAuthController.js";

const router = express.Router();

// Admins sign in with Google only (through Supabase Auth).
router.post("/google", googleAdminLogin);
// Old path, kept so an admin panel still calling it keeps working. Same Google-only check.
router.post("/supabase", googleAdminLogin);

export default router;
