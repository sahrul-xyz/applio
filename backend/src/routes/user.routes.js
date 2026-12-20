import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import { updateProfileSchema, changePasswordSchema } from "../validators/user.validator.js";

const router = Router();

router.use(authenticate);
router.put("/me", validateBody(updateProfileSchema), userController.updateMe);
router.patch("/me/password", validateBody(changePasswordSchema), userController.changePassword);

export default router;
