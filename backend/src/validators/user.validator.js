import { z } from "zod";
import { names } from "./auth.validator.js";

export const updateProfileSchema = z.object({
  name: names.nameSchema,
  email: names.emailSchema,
});

export const changePasswordSchema = z
  .object({
    current_password: z
      .string({ message: "Current password is required" })
      .min(1, "Current password is required"),
    new_password: names.passwordSchema,
  })
  .refine((data) => data.new_password !== data.current_password, {
    message: "New password must be different from current password",
    path: ["new_password"],
  });
