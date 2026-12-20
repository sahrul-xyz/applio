import { Router } from "express";
import * as applicationController from "../controllers/application.controller.js";
import * as noteController from "../controllers/note.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { noteBodySchema, listNotesQuerySchema } from "../validators/note.validator.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware.js";
import {
  applicationBodySchema,
  applicationIdSchema,
  applicationStatusSchema,
  listApplicationsQuerySchema,
} from "../validators/application.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", validateQuery(listApplicationsQuerySchema), applicationController.listApplications);
router.post("/", validateBody(applicationBodySchema), applicationController.createApplication);
router.get(
  "/:id",
  validateParams(applicationIdSchema),
  applicationController.getApplication
);
router.put(
  "/:id",
  validateParams(applicationIdSchema),
  validateBody(applicationBodySchema),
  applicationController.updateApplication
);
router.delete(
  "/:id",
  validateParams(applicationIdSchema),
  applicationController.deleteApplication
);
router.patch(
  "/:id/status",
  validateParams(applicationIdSchema),
  validateBody(applicationStatusSchema),
  applicationController.updateStatus
);
router.get(
  "/:id/history",
  validateParams(applicationIdSchema),
  applicationController.getHistory
);
router.get(
  "/:id/notes",
  validateParams(applicationIdSchema),
  validateQuery(listNotesQuerySchema),
  noteController.listNotes
);
router.post(
  "/:id/notes",
  validateParams(applicationIdSchema),
  validateBody(noteBodySchema),
  noteController.createNote
);

export default router;
