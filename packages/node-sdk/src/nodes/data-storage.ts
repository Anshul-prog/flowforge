import type { NodeDefinition } from '@flowforge/types';

const comingSoon = async () => ({
  main: [{ json: { status: 'coming_soon', message: 'Full integration coming soon. Node placed successfully.' } }],
});

export const postgresQuery: NodeDefinition = {
  type: 'postgres-query',
  displayName: 'PostgreSQL',
  description: 'Runs SQL queries against a PostgreSQL database.',
  icon: 'database',
  color: '#14B8A6',
  category: 'data',
  credentials: ['custom'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'connectionString', displayName: 'Connection String', type: 'string', required: true, placeholder: 'postgres://user:pass@host:5432/db' },
    { name: 'query', displayName: 'SQL Query', type: 'code', required: true, placeholder: 'SELECT * FROM users LIMIT 10' },
    { name: 'params', displayName: 'Parameters (JSON array)', type: 'json', required: false },
  ],
  execute: comingSoon,
};

export const mysqlQuery: NodeDefinition = {
  type: 'mysql-query',
  displayName: 'MySQL',
  description: 'Runs SQL queries against a MySQL database.',
  icon: 'database',
  color: '#14B8A6',
  category: 'data',
  credentials: ['custom'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'host', displayName: 'Host', type: 'string', required: true },
    { name: 'port', displayName: 'Port', type: 'number', required: false, default: 3306 },
    { name: 'database', displayName: 'Database', type: 'string', required: true },
    { name: 'query', displayName: 'SQL Query', type: 'code', required: true },
    { name: 'params', displayName: 'Parameters (JSON array)', type: 'json', required: false },
  ],
  execute: comingSoon,
};

export const mongodbOperation: NodeDefinition = {
  type: 'mongodb-operation',
  displayName: 'MongoDB',
  description: 'CRUD operations on MongoDB collections.',
  icon: 'database',
  color: '#14B8A6',
  category: 'data',
  credentials: ['custom'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'connectionString', displayName: 'Connection URI', type: 'string', required: true },
    { name: 'collection', displayName: 'Collection', type: 'string', required: true },
    {
      name: 'operation',
      displayName: 'Operation',
      type: 'select',
      required: true,
      default: 'find',
      options: [
        { label: 'Find', value: 'find' },
        { label: 'Insert One', value: 'insertOne' },
        { label: 'Update One', value: 'updateOne' },
        { label: 'Delete One', value: 'deleteOne' },
        { label: 'Aggregate', value: 'aggregate' },
      ],
    },
    { name: 'query', displayName: 'Query / Document (JSON)', type: 'json', required: false },
  ],
  execute: comingSoon,
};

export const redisGetSet: NodeDefinition = {
  type: 'redis-get-set',
  displayName: 'Redis',
  description: 'Get or set Redis keys.',
  icon: 'hard-drive',
  color: '#14B8A6',
  category: 'data',
  credentials: ['custom'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'url', displayName: 'Redis URL', type: 'string', required: true, placeholder: 'redis://localhost:6379' },
    {
      name: 'operation',
      displayName: 'Operation',
      type: 'select',
      required: true,
      default: 'get',
      options: [
        { label: 'GET', value: 'get' },
        { label: 'SET', value: 'set' },
        { label: 'DEL', value: 'del' },
        { label: 'HGETALL', value: 'hgetall' },
      ],
    },
    { name: 'key', displayName: 'Key', type: 'string', required: true },
    { name: 'value', displayName: 'Value', type: 'string', required: false },
    { name: 'ttl', displayName: 'TTL (seconds)', type: 'number', required: false },
  ],
  execute: comingSoon,
};

export const googleSheetsRead: NodeDefinition = {
  type: 'google-sheets-read',
  displayName: 'Google Sheets Read',
  description: 'Reads rows from a Google Sheets spreadsheet.',
  icon: 'table',
  color: '#14B8A6',
  category: 'data',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'spreadsheetId', displayName: 'Spreadsheet ID', type: 'string', required: true },
    { name: 'range', displayName: 'Range', type: 'string', required: true, default: 'Sheet1!A:Z', placeholder: 'Sheet1!A1:D100' },
    { name: 'headerRow', displayName: 'First Row as Headers', type: 'boolean', required: false, default: true },
  ],
  execute: comingSoon,
};

export const googleSheetsWrite: NodeDefinition = {
  type: 'google-sheets-write',
  displayName: 'Google Sheets Write',
  description: 'Writes or appends rows to a Google Sheets spreadsheet.',
  icon: 'table',
  color: '#14B8A6',
  category: 'data',
  credentials: ['oauth2'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'spreadsheetId', displayName: 'Spreadsheet ID', type: 'string', required: true },
    { name: 'range', displayName: 'Range', type: 'string', required: true, default: 'Sheet1!A:Z' },
    {
      name: 'operation',
      displayName: 'Operation',
      type: 'select',
      required: true,
      default: 'append',
      options: [
        { label: 'Append Rows', value: 'append' },
        { label: 'Update Range', value: 'update' },
        { label: 'Clear Range', value: 'clear' },
      ],
    },
  ],
  execute: comingSoon,
};

export const airtableOperation: NodeDefinition = {
  type: 'airtable-operation',
  displayName: 'Airtable',
  description: 'CRUD operations on Airtable records.',
  icon: 'layout-grid',
  color: '#14B8A6',
  category: 'data',
  credentials: ['apiKey'],
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'baseId', displayName: 'Base ID', type: 'string', required: true },
    { name: 'tableId', displayName: 'Table ID or Name', type: 'string', required: true },
    {
      name: 'operation',
      displayName: 'Operation',
      type: 'select',
      required: true,
      default: 'list',
      options: [
        { label: 'List Records', value: 'list' },
        { label: 'Get Record', value: 'get' },
        { label: 'Create Record', value: 'create' },
        { label: 'Update Record', value: 'update' },
        { label: 'Delete Record', value: 'delete' },
      ],
    },
    { name: 'recordId', displayName: 'Record ID', type: 'string', required: false },
    { name: 'fields', displayName: 'Fields (JSON)', type: 'json', required: false },
  ],
  execute: comingSoon,
};
