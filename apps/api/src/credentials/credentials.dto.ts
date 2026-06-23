import { z } from 'zod';

export const CreateCredentialSchema = z.object({
  name: z.string().min(1).max(160),
  /** Auth scheme: "oauth2" | "apiKey" | "basicAuth" | ... */
  type: z.string().min(1).max(60),
  /** Node type this credential is for: "slack" | "gmail" | ... */
  nodeType: z.string().min(1).max(60),
  /** Secret payload — encrypted server-side before storage, never returned. */
  data: z.record(z.unknown()),
});
export type CreateCredentialDto = z.infer<typeof CreateCredentialSchema>;
