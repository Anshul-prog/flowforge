import OpenAI from 'openai';
import type { NodeDefinition } from '@flowforge/types';

export const aiAgent: NodeDefinition = {
  type: 'ai-agent',
  displayName: 'AI Agent',
  description: 'Runs an LLM (OpenAI GPT-4o) with a system prompt over the input.',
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
    {
      name: 'systemPrompt',
      displayName: 'System Prompt',
      type: 'string',
      required: false,
      default: 'You are a helpful assistant.',
    },
    {
      name: 'prompt',
      displayName: 'User Prompt',
      type: 'string',
      required: false,
      description: 'Defaults to the incoming JSON if left empty.',
    },
  ],
  execute: async (ctx) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('AI Agent: OPENAI_API_KEY is not configured.');
    }
    const client = new OpenAI({ apiKey });
    const model = String(ctx.config.model ?? 'gpt-4o');
    const system = String(ctx.config.systemPrompt ?? 'You are a helpful assistant.');
    const prompt = ctx.config.prompt
      ? String(ctx.config.prompt)
      : JSON.stringify(ctx.input.map((i) => i.json));
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    });
    const output = completion.choices[0]?.message?.content ?? '';
    return { main: [{ json: { output, model } }] };
  },
};
