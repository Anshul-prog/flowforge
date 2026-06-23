import { z } from 'zod';

export const TriggerExecutionSchema = z.object({
  inputData: z.record(z.unknown()).optional(),
});
export type TriggerExecutionDto = z.infer<typeof TriggerExecutionSchema>;
