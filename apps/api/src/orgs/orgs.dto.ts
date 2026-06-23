import { z } from 'zod';

export const CreateOrgSchema = z.object({
  name: z.string().min(1).max(120),
});
export type CreateOrgDto = z.infer<typeof CreateOrgSchema>;

export const InviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'BUILDER', 'VIEWER']).default('BUILDER'),
});
export type InviteMemberDto = z.infer<typeof InviteMemberSchema>;
