import express from "express";
import auth from "../controller/authController.js";
import protect from "../middleware/auth.middleware.js";
import refreshAccessToken from "../controller/refreshTokenController.js";
import authorizeRole from "../middleware/role.middleware.js";

const router = express.Router();

router.post("/signup", auth.signUp);
router.post("/login", auth.login);
router.post("/logout", protect, auth.logout);
router.get("/refresh", refreshAccessToken);
router.get("/profile",protect,authorizeRole("recruiter"),auth.profile)

export default router;
