import type { NodeDefinition } from '@flowforge/types';
import { cronTrigger, manualTrigger, webhookTrigger } from './triggers';
import { emailTrigger, errorTrigger, fileWatchTrigger, formTrigger } from './triggers-extended';
import { httpRequest } from './http-request';
import { codeJs } from './code-js';
import { codePython } from './code-python';
import { ifCondition, merge } from './logic';
import {
  executeWorkflow,
  filterNode,
  loopOverItems,
  splitInBatches,
  stopAndError,
  switchNode,
  waitNode,
} from './logic-flow-extended';
import { setData } from './set-data';
import {
  aggregate,
  editFields,
  removeDuplicates,
  sortNode,
  splitOut,
  summarize,
} from './data-transform-extended';
import { delay } from './delay';
import { sendEmail, slackMessage } from './communication';
import { discordMessage, gmailRead, gmailSend, microsoftTeams } from './communication-extended';
import {
  airtableOperation,
  googleSheetsRead,
  googleSheetsWrite,
  mongodbOperation,
  mysqlQuery,
  postgresQuery,
  redisGetSet,
} from './data-storage';
import {
  asanaTask,
  githubIssue,
  githubPr,
  jiraIssue,
  linearIssue,
  notionDatabase,
  notionPage,
  trelloCard,
} from './productivity';
import {
  hubspotContact,
  hubspotDeal,
  pipedriveDeal,
  salesforceRecord,
  shopifyOrder,
  stripePayment,
} from './crm-sales';
import { aiAgent } from './ai-agent';
import {
  aiTransform,
  classifyText,
  extractData,
  openaiChat,
  summarizeText,
} from './ai-extended';

/** All node definitions, grouped by picker category, in display order. */
export const allNodes: NodeDefinition[] = [
  // Triggers
  webhookTrigger,
  cronTrigger,
  manualTrigger,
  emailTrigger,
  formTrigger,
  errorTrigger,
  fileWatchTrigger,
  // Communication
  sendEmail,
  slackMessage,
  gmailSend,
  gmailRead,
  discordMessage,
  microsoftTeams,
  // Data & Storage
  httpRequest,
  postgresQuery,
  mysqlQuery,
  mongodbOperation,
  redisGetSet,
  googleSheetsRead,
  googleSheetsWrite,
  airtableOperation,
  // Productivity
  notionPage,
  notionDatabase,
  githubIssue,
  githubPr,
  jiraIssue,
  linearIssue,
  trelloCard,
  asanaTask,
  // CRM & Sales
  hubspotContact,
  hubspotDeal,
  salesforceRecord,
  pipedriveDeal,
  stripePayment,
  shopifyOrder,
  // Logic & Flow
  ifCondition,
  switchNode,
  merge,
  loopOverItems,
  splitInBatches,
  waitNode,
  stopAndError,
  executeWorkflow,
  filterNode,
  delay,
  // Data Transform
  setData,
  editFields,
  aggregate,
  splitOut,
  sortNode,
  removeDuplicates,
  summarize,
  // Code
  codeJs,
  codePython,
  // AI
  aiAgent,
  aiTransform,
  openaiChat,
  classifyText,
  extractData,
  summarizeText,
];
