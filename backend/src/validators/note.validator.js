import { z } from "zod";

export const noteBodySchema = z.object({
  content: z
    .string({ message: "Content is required" })
    .trim()
    .min(1, "Content is required"),
});

export const noteIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listNotesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
