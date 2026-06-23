import { z } from 'zod';

export const UpdateProfileSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    avatarUrl: z.string().url().max(2048).optional(),
  })
  .refine((d) => d.name !== undefined || d.avatarUrl !== undefined, {
    message: 'Provide at least one field to update.',
  });
export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;
