import { Router } from "express";
import * as googleCalendarController from "../controllers/google-calendar.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/callback", googleCalendarController.callback);
router.get("/status", authenticate, googleCalendarController.getStatus);
router.get("/connect", authenticate, googleCalendarController.connect);
router.delete("/disconnect", authenticate, googleCalendarController.disconnect);

export default router;
