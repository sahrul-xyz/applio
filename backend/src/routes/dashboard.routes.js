import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validateQuery } from "../middlewares/validate.middleware.js";
import { upcomingInterviewsQuerySchema } from "../validators/dashboard.validator.js";

const router = Router();

router.use(authenticate);
router.get("/summary", dashboardController.getSummary);
router.get("/status-distribution", dashboardController.getStatusDistribution);
router.get(
  "/upcoming-interviews",
  validateQuery(upcomingInterviewsQuerySchema),
  dashboardController.getUpcomingInterviews
);

export default router;
