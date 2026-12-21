import { z } from "zod";
import { names } from "./auth.validator.js";

const tagListSchema = z
  .array(
    z
      .string({ message: "Item must be a text string" })
      .trim()
      .min(1, "Item cannot be empty")
      .max(50, "Each item must be at most 50 characters")
  )
  .max(20, "At most 20 items allowed");

const educationSchema = z
  .object({
    school: z.string().trim().max(150, "School must be at most 150 characters").optional().default(""),
    degree: z.string().trim().max(150, "Degree must be at most 150 characters").optional().default(""),
    period: z.string().trim().max(100, "Period must be at most 100 characters").optional().default(""),
  })
  .nullable();

export const updateProfileSchema = z.object({
  name: names.nameSchema,
  email: names.emailSchema,
  about: z.string().trim().max(1000, "About me must be at most 1000 characters").nullable().optional(),
  interests: tagListSchema.nullable().optional(),
  education: educationSchema.optional(),
  skills: tagListSchema.nullable().optional(),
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
