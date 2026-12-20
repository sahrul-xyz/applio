import { Router } from "express";
import * as noteController from "../controllers/note.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validateBody, validateParams } from "../middlewares/validate.middleware.js";
import { noteBodySchema, noteIdSchema } from "../validators/note.validator.js";

const router = Router();

router.use(authenticate);
router.get("/:id", validateParams(noteIdSchema), noteController.getNote);
router.put(
  "/:id",
  validateParams(noteIdSchema),
  validateBody(noteBodySchema),
  noteController.updateNote
);
router.delete("/:id", validateParams(noteIdSchema), noteController.deleteNote);

export default router;
