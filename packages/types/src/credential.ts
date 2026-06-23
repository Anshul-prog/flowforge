/**
 * Safe, client-facing view of a stored credential. The encrypted `dataEnc`
 * blob and decrypted secrets are NEVER exposed through the API.
 */
export interface CredentialSummary {
  id: string;
  name: string;
  /** Auth scheme, e.g. "oauth2" | "apiKey" | "basicAuth". */
  type: string;
  /** Which node type this credential is for, e.g. "slack". */
  nodeType: string;
  /** UTC ISO 8601. */
  createdAt: string;
  /** UTC ISO 8601. */
  updatedAt: string;
}
