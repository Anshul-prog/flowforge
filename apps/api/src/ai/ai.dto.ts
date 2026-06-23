import { z } from 'zod';

export const BuildSchema = z.object({ prompt: z.string().min(1).max(4000) });
export type BuildDto = z.infer<typeof BuildSchema>;

export const DiagnoseSchema = z.object({ executionId: z.string().min(1) });
export type DiagnoseDto = z.infer<typeof DiagnoseSchema>;

export const SuggestNextSchema = z.object({
  currentNodes: z.array(z.unknown()).default([]),
  lastNodeType: z.string().default(''),
});
export type SuggestNextDto = z.infer<typeof SuggestNextSchema>;
