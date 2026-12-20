import { z } from "zod";
import { INTERVIEW_TYPES } from "../models/interview.model.js";
import {
  hasIsoOffset,
  isValidTimezone,
  offsetMatchesTimezone,
} from "../utils/timezone.js";

const emptyToNull = (schema) =>
  z.preprocess((value) => (value === "" ? null : value), schema.nullable().optional());

const interviewDateSchema = z
  .string({ message: "Interview date is required" })
  .refine(hasIsoOffset, "Interview date must be ISO 8601 with an offset")
  .refine(
    (value) => !Number.isNaN(new Date(value).getTime()),
    "Interview date must be a valid date and time"
  );

export const interviewBodySchema = z
  .object({
    application_id: z.coerce.number().int().positive({
      message: "Application ID is required",
    }),
    interview_date: interviewDateSchema,
    duration_minutes: z.coerce
      .number()
      .int()
      .min(15, "Duration must be at least 15 minutes")
      .max(1440, "Duration must be at most 1440 minutes")
      .default(60),
    timezone: z
      .string({ message: "Timezone is required" })
      .trim()
      .max(64, "Timezone is too long")
      .default("UTC"),
    interview_type: z.enum(INTERVIEW_TYPES, { message: "Invalid interview type" }),
    location: emptyToNull(z.string().max(255, "Location must be at most 255 characters")),
    meeting_url: emptyToNull(
      z.string().url("Meeting URL must be a valid URL").max(2048, "Meeting URL is too long")
    ),
    notes: emptyToNull(z.string()),
  })
  .superRefine((data, ctx) => {
    if (!isValidTimezone(data.timezone)) {
      ctx.addIssue({
        code: "custom",
        path: ["timezone"],
        message: "Invalid IANA timezone",
      });
      return;
    }
    const date = new Date(data.interview_date);
    if (Number.isNaN(date.getTime())) return;
    if (!offsetMatchesTimezone(data.interview_date, date, data.timezone)) {
      ctx.addIssue({
        code: "custom",
        path: ["interview_date"],
        message: "Interview date offset does not match timezone",
      });
    }
  });

export const interviewIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listInterviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  application_id: z.coerce.number().int().positive().optional(),
  sortBy: z.enum(["interview_date", "created_at", "updated_at"]).default("interview_date"),
  sortOrder: z
    .string()
    .default("ASC")
    .transform((value) => value.toUpperCase())
    .pipe(z.enum(["ASC", "DESC"])),
});
