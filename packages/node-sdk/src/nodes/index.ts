import type { NodeDefinition } from '@flowforge/types';
import { cronTrigger, manualTrigger, webhookTrigger } from './triggers';
import { httpRequest } from './http-request';
import { codeJs } from './code-js';
import { ifCondition, merge } from './logic';
import { setData } from './set-data';
import { delay } from './delay';
import { sendEmail, slackMessage } from './communication';
import { aiAgent } from './ai-agent';

/** All Phase-1 node definitions, in display order. */
export const allNodes: NodeDefinition[] = [
  webhookTrigger,
  cronTrigger,
  manualTrigger,
  httpRequest,
  codeJs,
  ifCondition,
  setData,
  merge,
  delay,
  sendEmail,
  slackMessage,
  aiAgent,
];
