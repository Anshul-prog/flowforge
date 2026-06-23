import { z } from 'zod';

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(120),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a hex color like #6366f1')
    .optional(),
});
export type CreateProjectDto = z.infer<typeof CreateProjectSchema>;
