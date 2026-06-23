import type { NodeDefinition } from '@flowforge/types';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const httpRequest: NodeDefinition = {
  type: 'http-request',
  displayName: 'HTTP Request',
  description: 'Makes an HTTP request and outputs the response.',
  icon: 'globe',
  color: '#3b82f6',
  category: 'action',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'method',
      displayName: 'Method',
      type: 'select',
      required: true,
      default: 'GET',
      options: METHODS.map((m) => ({ label: m, value: m })),
    },
    { name: 'url', displayName: 'URL', type: 'string', required: true, placeholder: 'https://api.example.com/x' },
    { name: 'headers', displayName: 'Headers (JSON)', type: 'json', required: false },
    { name: 'body', displayName: 'Body (JSON)', type: 'json', required: false },
  ],
  execute: async (ctx) => {
    const method = String(ctx.config.method ?? 'GET').toUpperCase();
    const url = ctx.config.url as string | undefined;
    if (!url) {
      throw new Error('HTTP Request: "url" is required.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      ...((ctx.config.headers as Record<string, string> | undefined) ?? {}),
    };
    const sendBody = !['GET', 'HEAD'].includes(method) && ctx.config.body != null;
    const response = await fetch(url, {
      method,
      headers,
      body: sendBody
        ? typeof ctx.config.body === 'string'
          ? ctx.config.body
          : JSON.stringify(ctx.config.body)
        : undefined,
      signal: ctx.signal,
    });
    const text = await response.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      // non-JSON response — keep raw text
    }
    return {
      main: [
        {
          json: {
            status: response.status,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries()),
            body,
          },
        },
      ],
    };
  },
};
