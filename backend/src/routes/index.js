import { Router } from "express";
import { env } from "../config/environment.js";
import userRoutes from "./user.routes.js";
import applicationRoutes from "./application.routes.js";
import interviewRoutes from "./interview.routes.js";
import noteRoutes from "./note.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import googleCalendarRoutes from "./google-calendar.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Request successful",
    data: {
      status: "ok",
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    },
  });
});

router.use("/users", userRoutes);
router.use("/applications", applicationRoutes);
router.use("/interviews", interviewRoutes);
router.use("/notes", noteRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/integrations/google-calendar", googleCalendarRoutes);

export default router;
