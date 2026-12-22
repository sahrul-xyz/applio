import { Router } from "express";
import * as interviewController from "../controllers/interview.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware.js";
import {
  interviewBodySchema,
  interviewIdSchema,
  listInterviewsQuerySchema,
} from "../validators/interview.validator.js";

const router = Router();

router.use(authenticate);
router.get("/", validateQuery(listInterviewsQuerySchema), interviewController.listInterviews);
router.post("/", validateBody(interviewBodySchema), interviewController.createInterview);
router.get(
  "/:id",
  validateParams(interviewIdSchema),
  interviewController.getInterview
);
router.put(
  "/:id",
  validateParams(interviewIdSchema),
  validateBody(interviewBodySchema),
  interviewController.updateInterview
);
router.delete(
  "/:id",
  validateParams(interviewIdSchema),
  interviewController.deleteInterview
);
router.post(
  "/:id/calendar-sync",
  validateParams(interviewIdSchema),
  interviewController.syncInterview
);

export default router;
