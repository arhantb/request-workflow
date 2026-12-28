import { z } from "zod";

export const createRequestSchema = z.object({
  title: z.string().trim()
    .min(3, "Title needs at least 3 characters")
    .max(100, "Title must be 100 characters or fewer"),
  description: z.string().trim()
    .min(10, "Description needs at least 10 characters")
    .max(1000, "Description must be 1,000 characters or fewer"),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
