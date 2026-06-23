import type { NodeDefinition } from '@flowforge/types';

export const sendEmail: NodeDefinition = {
  type: 'send-email',
  displayName: 'Send Email',
  description: 'Sends an email via Resend.',
  icon: 'mail',
  color: '#ec4899',
  category: 'communication',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'to', displayName: 'To', type: 'string', required: true },
    { name: 'subject', displayName: 'Subject', type: 'string', required: true },
    { name: 'html', displayName: 'HTML Body', type: 'string', required: true },
  ],
  execute: async (ctx) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('Send Email: RESEND_API_KEY is not configured.');
    }
    const from = process.env.EMAIL_FROM ?? 'FlowForge <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: ctx.config.to, subject: ctx.config.subject, html: ctx.config.html }),
      signal: ctx.signal,
    });
    const data = (await response.json()) as { id?: string; message?: string };
    if (!response.ok) {
      throw new Error(`Send Email failed: ${data.message ?? response.status}`);
    }
    return { main: [{ json: { id: data.id, to: ctx.config.to } }] };
  },
};

export const slackMessage: NodeDefinition = {
  type: 'slack-message',
  displayName: 'Slack Message',
  description: 'Posts a message to a Slack channel.',
  icon: 'message-square',
  color: '#4a154b',
  category: 'communication',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'channel', displayName: 'Channel', type: 'string', required: true, placeholder: '#general' },
    { name: 'text', displayName: 'Message', type: 'string', required: true },
  ],
  execute: async (ctx) => {
    const token =
      (ctx.credentials?.accessToken as string | undefined) ??
      (ctx.credentials?.token as string | undefined);
    if (!token) {
      throw new Error('Slack Message: missing Slack credential (accessToken).');
    }
    const response = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ channel: ctx.config.channel, text: ctx.config.text }),
      signal: ctx.signal,
    });
    const data = (await response.json()) as { ok: boolean; ts?: string; channel?: string; error?: string };
    if (!data.ok) {
      throw new Error(`Slack Message failed: ${data.error ?? 'unknown error'}`);
    }
    return { main: [{ json: { ts: data.ts, channel: data.channel } }] };
  },
};
