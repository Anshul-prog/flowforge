import type { NodeDefinition } from '@flowforge/types';

const comingSoon = async () => ({
  main: [{ json: { status: 'coming_soon', message: 'Full integration coming soon. Node placed successfully.' } }],
});

export const gmailSend: NodeDefinition = {
  type: 'gmail-send',
  displayName: 'Gmail Send',
  description: 'Sends an email via Gmail OAuth2.',
  icon: 'send',
  color: '#22C55E',
  category: 'communication',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'to', displayName: 'To', type: 'string', required: true, placeholder: 'recipient@example.com' },
    { name: 'subject', displayName: 'Subject', type: 'string', required: true },
    { name: 'body', displayName: 'Body (HTML)', type: 'string', required: true },
    { name: 'cc', displayName: 'CC', type: 'string', required: false },
    { name: 'bcc', displayName: 'BCC', type: 'string', required: false },
  ],
  execute: comingSoon,
};

export const gmailRead: NodeDefinition = {
  type: 'gmail-read',
  displayName: 'Gmail Read',
  description: 'Reads and searches Gmail messages.',
  icon: 'mail-open',
  color: '#22C55E',
  category: 'communication',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'query', displayName: 'Search Query', type: 'string', required: false, placeholder: 'from:user@example.com is:unread' },
    { name: 'maxResults', displayName: 'Max Results', type: 'number', required: false, default: 10 },
    { name: 'labelIds', displayName: 'Label IDs', type: 'string', required: false, placeholder: 'INBOX' },
  ],
  execute: comingSoon,
};

export const discordMessage: NodeDefinition = {
  type: 'discord-message',
  displayName: 'Discord Message',
  description: 'Posts a message to a Discord channel via webhook.',
  icon: 'message-circle',
  color: '#5865F2',
  category: 'communication',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'webhookUrl', displayName: 'Webhook URL', type: 'string', required: true },
    { name: 'content', displayName: 'Message', type: 'string', required: true },
    { name: 'username', displayName: 'Username Override', type: 'string', required: false },
    { name: 'avatarUrl', displayName: 'Avatar URL', type: 'string', required: false },
  ],
  execute: comingSoon,
};

export const microsoftTeams: NodeDefinition = {
  type: 'microsoft-teams',
  displayName: 'Microsoft Teams',
  description: 'Posts a message to a Teams channel.',
  icon: 'users',
  color: '#6264A7',
  category: 'communication',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'teamId', displayName: 'Team ID', type: 'string', required: true },
    { name: 'channelId', displayName: 'Channel ID', type: 'string', required: true },
    { name: 'message', displayName: 'Message', type: 'string', required: true },
  ],
  execute: comingSoon,
};
