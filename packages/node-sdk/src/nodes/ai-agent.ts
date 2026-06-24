import OpenAI from 'openai';
import type { NodeDefinition } from '@flowforge/types';
import { searchMemory, upsertMemory } from '../lib/vector-store';

export const aiAgent: NodeDefinition = {
  type: 'ai-agent',
  displayName: 'AI Agent',
  description: 'Runs an LLM (OpenAI GPT-4o) with a system prompt and optional vector memory.',
  icon: 'sparkles',
  color: '#9333ea',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'model',
      displayName: 'Model',
      type: 'select',
      required: true,
      default: 'gpt-4o',
      options: [
        { label: 'gpt-4o', value: 'gpt-4o' },
        { label: 'gpt-4o-mini', value: 'gpt-4o-mini' },
      ],
    },
    { name: 'systemPrompt', displayName: 'System Prompt', type: 'string', required: false, default: 'You are a helpful assistant.' },
    { name: 'prompt', displayName: 'User Prompt', type: 'string', required: false, description: 'Defaults to the incoming JSON if empty.' },
    { name: 'memoryEnabled', displayName: 'Use Vector Memory', type: 'boolean', required: false, default: false },
  ],
  execute: async (ctx) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('AI Agent: OPENAI_API_KEY is not configured.');
    }
    const client = new OpenAI({ apiKey });
    const model = String(ctx.config.model ?? 'gpt-4o');
    const system = String(ctx.config.systemPrompt ?? 'You are a helpful assistant.');
    const prompt = ctx.config.prompt ? String(ctx.config.prompt) : JSON.stringify(ctx.input.map((i) => i.json));
    const memoryEnabled = ctx.config.memoryEnabled === true;

    let memoryContext = '';
    if (memoryEnabled) {
      try {
        const hits = await searchMemory(prompt, 4, {
          must: [{ key: 'orgId', match: { value: ctx.orgId } }],
        });
        memoryContext = hits.map((h) => h.text).join('\n---\n');
      } catch (error) {
        ctx.log('warn', 'AI Agent: memory search failed', { err: String(error) });
      }
    }

    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: memoryContext ? `${system}\n\nRelevant memory:\n${memoryContext}` : system },
        { role: 'user', content: prompt },
      ],
    });
    const output = completion.choices[0]?.message?.content ?? '';

    if (memoryEnabled) {
      try {
        await upsertMemory(`Q: ${prompt}\nA: ${output}`, {
          orgId: ctx.orgId,
          workflowId: ctx.workflowId,
          executionId: ctx.executionId,
        });
      } catch (error) {
        ctx.log('warn', 'AI Agent: memory upsert failed', { err: String(error) });
      }
    }

    return { main: [{ json: { output, model, memoryUsed: memoryEnabled } }] };
  },
};
