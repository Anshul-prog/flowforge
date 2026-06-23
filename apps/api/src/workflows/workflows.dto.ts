import { z } from 'zod';
import { WorkflowDefinitionSchema } from '@flowforge/types';

export const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  projectId: z.string().optional(),
  tags: z.array(z.string()).max(20).optional(),
});
export type CreateWorkflowDto = z.infer<typeof CreateWorkflowSchema>;

export const UpdateWorkflowSchema = z
  .object({
    name: z.string().min(1).max(160).optional(),
    description: z.string().max(2000).nullable().optional(),
    projectId: z.string().nullable().optional(),
    tags: z.array(z.string()).max(20).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' });
export type UpdateWorkflowDto = z.infer<typeof UpdateWorkflowSchema>;

export const SaveVersionSchema = z.object({
  definition: WorkflowDefinitionSchema,
  changelog: z.string().max(500).optional(),
});
export type SaveVersionDto = z.infer<typeof SaveVersionSchema>;

export const ActivateSchema = z.object({ active: z.boolean().optional() });
export type ActivateDto = z.infer<typeof ActivateSchema>;
