export interface CredentialField {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean;
}

export interface ServiceDef {
  slug: string; // stored as credential.nodeType
  label: string;
  initial: string;
  bg: string;
  fg: string;
  authType: string; // credential.type (auth scheme)
  fields: CredentialField[];
}

/** Services offered in the "Add Credential" picker (mirrors the exported design grid). */
export const SERVICES: ServiceDef[] = [
  {
    slug: 'slack',
    label: 'Slack',
    initial: 'S',
    bg: 'rgba(74,21,75,0.6)',
    fg: '#e879f9',
    authType: 'oauth2',
    fields: [{ key: 'token', label: 'OAuth Access Token', placeholder: 'xoxb-…', secret: true }],
  },
  {
    slug: 'gmail',
    label: 'Gmail',
    initial: 'G',
    bg: 'rgba(127,29,29,0.4)',
    fg: '#f87171',
    authType: 'oauth2',
    fields: [{ key: 'token', label: 'OAuth Access Token', placeholder: 'ya29.…', secret: true }],
  },
  {
    slug: 'github',
    label: 'GitHub',
    initial: 'GH',
    bg: 'rgba(30,30,46,0.9)',
    fg: '#F1F5F9',
    authType: 'apiKey',
    fields: [{ key: 'token', label: 'Personal Access Token', placeholder: 'ghp_…', secret: true }],
  },
  {
    slug: 'stripe',
    label: 'Stripe',
    initial: 'St',
    bg: 'rgba(67,56,202,0.4)',
    fg: '#a5b4fc',
    authType: 'apiKey',
    fields: [{ key: 'apiKey', label: 'Secret Key', placeholder: 'sk_live_…', secret: true }],
  },
  {
    slug: 'postgres',
    label: 'Postgres',
    initial: 'Pg',
    bg: 'rgba(30,58,138,0.4)',
    fg: '#60a5fa',
    authType: 'basicAuth',
    fields: [{ key: 'connectionString', label: 'Connection String', placeholder: 'postgres://…', secret: true }],
  },
  {
    slug: 'http',
    label: 'HTTP',
    initial: '{ }',
    bg: 'rgba(30,30,46,0.9)',
    fg: '#94A3B8',
    authType: 'bearerToken',
    fields: [{ key: 'token', label: 'Bearer Token', placeholder: 'Token…', secret: true }],
  },
];

const BY_SLUG = new Map(SERVICES.map((s) => [s.slug, s]));

/** Avatar metadata for an existing credential, by its nodeType (falls back to a neutral tile). */
export function serviceForNodeType(nodeType: string): { initial: string; bg: string; fg: string } {
  const found = BY_SLUG.get(nodeType);
  if (found) return { initial: found.initial, bg: found.bg, fg: found.fg };
  return { initial: (nodeType[0] ?? '?').toUpperCase(), bg: 'rgba(30,30,46,0.9)', fg: '#94A3B8' };
}
