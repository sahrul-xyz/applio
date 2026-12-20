import { z } from "zod";
import { APPLICATION_STATUSES, JOB_TYPES } from "../models/application.model.js";

const SORT_FIELDS = [
  "company_name",
  "job_position",
  "status",
  "job_type",
  "application_date",
  "salary_min",
  "salary_max",
  "created_at",
  "updated_at",
];

const emptyToNull = (schema) =>
  z.preprocess((value) => (value === "" ? null : value), schema.nullable().optional());

const dateOnlySchema = z
  .string({ message: "Application date is required" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Application date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "Application date must be a valid date");

const salarySchema = emptyToNull(
  z.coerce
    .number({ message: "Salary must be a number" })
    .nonnegative("Salary must be greater than or equal to 0")
    .max(9999999999.99, "Salary is too large")
);

export const applicationBodySchema = z
  .object({
    company_name: z
      .string({ message: "Company name is required" })
      .trim()
      .min(1, "Company name is required")
      .max(150, "Company name must be at most 150 characters"),
    job_position: z
      .string({ message: "Job position is required" })
      .trim()
      .min(1, "Job position is required")
      .max(150, "Job position must be at most 150 characters"),
    job_type: z.enum(JOB_TYPES, { message: "Invalid job type" }),
    location: emptyToNull(z.string().max(150, "Location must be at most 150 characters")),
    salary_min: salarySchema,
    salary_max: salarySchema,
    application_date: dateOnlySchema,
    job_url: emptyToNull(
      z.string().url("Job URL must be a valid URL").max(2048, "Job URL is too long")
    ),
    description: emptyToNull(z.string()),
  })
  .refine(
    (data) =>
      data.salary_min == null ||
      data.salary_max == null ||
      data.salary_min <= data.salary_max,
    {
      message: "Salary minimum must be less than or equal to salary maximum",
      path: ["salary_max"],
    }
  );

export const applicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES, { message: "Invalid application status" }),
});

export const applicationIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  job_type: z.enum(JOB_TYPES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(SORT_FIELDS).default("created_at"),
  sortOrder: z
    .string()
    .default("DESC")
    .transform((value) => value.toUpperCase())
    .pipe(z.enum(["ASC", "DESC"])),
});
