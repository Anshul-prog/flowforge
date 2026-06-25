import type { NodeDefinition } from '@flowforge/types';

const comingSoon = async () => ({
  main: [{ json: { status: 'coming_soon', message: 'Full integration coming soon. Node placed successfully.' } }],
});

export const emailTrigger: NodeDefinition = {
  type: 'email-trigger',
  displayName: 'Email Trigger',
  description: 'Fires when a new email arrives via IMAP.',
  icon: 'mail-open',
  color: '#3B82F6',
  category: 'trigger',
  credentials: ['custom'],
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'host', displayName: 'IMAP Host', type: 'string', required: true, placeholder: 'imap.gmail.com' },
    { name: 'port', displayName: 'Port', type: 'number', required: true, default: 993 },
    { name: 'folder', displayName: 'Folder', type: 'string', required: false, default: 'INBOX' },
    { name: 'unseen', displayName: 'Only Unseen', type: 'boolean', required: false, default: true },
  ],
  execute: comingSoon,
};

export const formTrigger: NodeDefinition = {
  type: 'form-trigger',
  displayName: 'Form Trigger',
  description: 'Generates a hosted form URL and fires on submission.',
  icon: 'file-text',
  color: '#3B82F6',
  category: 'trigger',
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'title', displayName: 'Form Title', type: 'string', required: true, placeholder: 'Contact Form' },
    {
      name: 'fields',
      displayName: 'Fields (JSON)',
      type: 'json',
      required: false,
      description: 'Array of { name, type, required } field definitions.',
    },
    { name: 'submitLabel', displayName: 'Submit Button Label', type: 'string', required: false, default: 'Submit' },
  ],
  execute: comingSoon,
};

export const errorTrigger: NodeDefinition = {
  type: 'error-trigger',
  displayName: 'Error Trigger',
  description: 'Fires when another workflow execution fails.',
  icon: 'alert-triangle',
  color: '#EF4444',
  category: 'trigger',
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'workflowId', displayName: 'Workflow ID (optional)', type: 'string', required: false, description: 'Leave empty to catch errors from any workflow.' },
  ],
  execute: comingSoon,
};

export const fileWatchTrigger: NodeDefinition = {
  type: 'file-watch-trigger',
  displayName: 'File Watch',
  description: 'Watches an S3 path or folder for new files.',
  icon: 'folder-search',
  color: '#3B82F6',
  category: 'trigger',
  credentials: ['apiKey'],
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'bucket', displayName: 'S3 Bucket', type: 'string', required: true },
    { name: 'prefix', displayName: 'Key Prefix', type: 'string', required: false, placeholder: 'uploads/' },
    { name: 'region', displayName: 'AWS Region', type: 'string', required: false, default: 'us-east-1' },
  ],
  execute: comingSoon,
};
