import { z } from "zod";

export const createRequestSchema = z.object({
  title: z.string().trim().min(3, "Title needs at least 3 characters").max(100),
  description: z.string().trim().min(10, "Description needs at least 10 characters").max(1000),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
