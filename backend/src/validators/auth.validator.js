import { z } from "zod";

const nameSchema = z
  .string({ message: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be at most 100 characters");

const emailSchema = z
  .string({ message: "Email is required" })
  .trim()
  .toLowerCase()
  .max(150, "Email must be at most 150 characters")
  .email("Invalid email format");

const passwordSchema = z
  .string({ message: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ message: "Password is required" }).min(1, "Password is required"),
});

export const names = { nameSchema, emailSchema, passwordSchema };
