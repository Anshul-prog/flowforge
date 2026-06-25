import OpenAI from 'openai';
import type { NodeDataItem, NodeDefinition } from '@flowforge/types';

function client(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured.');
  return new OpenAI({ apiKey });
}

const MODEL_OPTIONS = [
  { label: 'gpt-4o', value: 'gpt-4o' },
  { label: 'gpt-4o-mini', value: 'gpt-4o-mini' },
];

function inputText(input: NodeDataItem[]): string {
  return JSON.stringify(input.map((i) => i.json));
}

export const openaiChat: NodeDefinition = {
  type: 'openai-chat',
  displayName: 'OpenAI Chat',
  description: 'Calls OpenAI chat completions with a configurable model and prompt.',
  icon: 'bot',
  color: '#6366F1',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'model', displayName: 'Model', type: 'select', required: true, default: 'gpt-4o-mini', options: MODEL_OPTIONS },
    { name: 'systemPrompt', displayName: 'System Prompt', type: 'string', required: false, default: 'You are a helpful assistant.' },
    { name: 'prompt', displayName: 'User Prompt', type: 'string', required: false, description: 'Defaults to the incoming JSON if empty.' },
    { name: 'temperature', displayName: 'Temperature', type: 'number', required: false, default: 0.7 },
  ],
  execute: async (ctx) => {
    const model = String(ctx.config.model ?? 'gpt-4o-mini');
    const system = String(ctx.config.systemPrompt ?? 'You are a helpful assistant.');
    const prompt = ctx.config.prompt ? String(ctx.config.prompt) : inputText(ctx.input);
    const completion = await client().chat.completions.create({
      model,
      temperature: Number(ctx.config.temperature ?? 0.7),
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    });
    return { main: [{ json: { output: completion.choices[0]?.message?.content ?? '', model } }] };
  },
};

export const aiTransform: NodeDefinition = {
  type: 'ai-transform',
  displayName: 'AI Transform',
  description: 'Describe a transformation in plain English; AI applies it to the data.',
  icon: 'wand',
  color: '#6366F1',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'instruction', displayName: 'Instruction', type: 'string', required: true, placeholder: 'Capitalize every name and add a greeting field.' },
    { name: 'model', displayName: 'Model', type: 'select', required: false, default: 'gpt-4o-mini', options: MODEL_OPTIONS },
  ],
  execute: async (ctx) => {
    const instruction = String(ctx.config.instruction ?? '');
    const model = String(ctx.config.model ?? 'gpt-4o-mini');
    const completion = await client().chat.completions.create({
      model,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You transform JSON data. Apply the user instruction to the provided "items" array and respond with JSON of the shape {"items": [...]}. Return only valid JSON.',
        },
        { role: 'user', content: `Instruction: ${instruction}\n\nData: ${inputText(ctx.input)}` },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? '{"items":[]}';
    let items: unknown[] = [];
    try {
      const parsed = JSON.parse(raw) as { items?: unknown[] };
      items = Array.isArray(parsed.items) ? parsed.items : [];
    } catch {
      items = [];
    }
    return {
      main: items.map((it) => ({
        json: it && typeof it === 'object' ? (it as Record<string, unknown>) : { value: it },
      })),
    };
  },
};

export const classifyText: NodeDefinition = {
  type: 'classify-text',
  displayName: 'Classify Text',
  description: 'Classifies text into one of several categories using AI.',
  icon: 'tag',
  color: '#6366F1',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'text', displayName: 'Text (expression)', type: 'expression', required: false, placeholder: '$json.message' },
    { name: 'categories', displayName: 'Categories (comma-separated)', type: 'string', required: true, placeholder: 'positive, negative, neutral' },
    { name: 'model', displayName: 'Model', type: 'select', required: false, default: 'gpt-4o-mini', options: MODEL_OPTIONS },
  ],
  execute: async (ctx) => {
    const categories = String(ctx.config.categories ?? '')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const model = String(ctx.config.model ?? 'gpt-4o-mini');
    const openai = client();
    const out: NodeDataItem[] = [];
    for (const item of ctx.input.length ? ctx.input : [{ json: {} }]) {
      const text = ctx.config.text ? String(ctx.config.text) : JSON.stringify(item.json);
      const completion = await openai.chat.completions.create({
        model,
        messages: [
          {
            role: 'system',
            content: `Classify the text into exactly one of these categories: ${categories.join(', ')}. Respond with only the category name.`,
          },
          { role: 'user', content: text },
        ],
      });
      const category = (completion.choices[0]?.message?.content ?? '').trim();
      out.push({ json: { ...item.json, category } });
    }
    return { main: out };
  },
};

export const extractData: NodeDefinition = {
  type: 'extract-data',
  displayName: 'Extract Data',
  description: 'Extracts structured fields from unstructured text using AI.',
  icon: 'file-search',
  color: '#6366F1',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'text', displayName: 'Text (expression)', type: 'expression', required: false, placeholder: '$json.body' },
    { name: 'schema', displayName: 'Fields to Extract (JSON)', type: 'json', required: true, description: 'Object describing the fields to extract, e.g. { "name": "string", "email": "string" }.' },
    { name: 'model', displayName: 'Model', type: 'select', required: false, default: 'gpt-4o-mini', options: MODEL_OPTIONS },
  ],
  execute: async (ctx) => {
    const schema = ctx.config.schema ?? {};
    const model = String(ctx.config.model ?? 'gpt-4o-mini');
    const openai = client();
    const out: NodeDataItem[] = [];
    for (const item of ctx.input.length ? ctx.input : [{ json: {} }]) {
      const text = ctx.config.text ? String(ctx.config.text) : JSON.stringify(item.json);
      const completion = await openai.chat.completions.create({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Extract the following fields from the text and respond as JSON matching this shape: ${JSON.stringify(schema)}. Use null for anything not present.`,
          },
          { role: 'user', content: text },
        ],
      });
      let extracted: Record<string, unknown> = {};
      try {
        extracted = JSON.parse(completion.choices[0]?.message?.content ?? '{}') as Record<string, unknown>;
      } catch {
        extracted = {};
      }
      out.push({ json: { ...item.json, ...extracted } });
    }
    return { main: out };
  },
};

export const summarizeText: NodeDefinition = {
  type: 'summarize-text',
  displayName: 'Summarize Text',
  description: 'Summarizes a long document using AI.',
  icon: 'align-left',
  color: '#6366F1',
  category: 'ai',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'text', displayName: 'Text (expression)', type: 'expression', required: false, placeholder: '$json.content' },
    {
      name: 'length',
      displayName: 'Summary Length',
      type: 'select',
      required: false,
      default: 'short',
      options: [
        { label: 'One sentence', value: 'sentence' },
        { label: 'Short paragraph', value: 'short' },
        { label: 'Detailed', value: 'detailed' },
      ],
    },
    { name: 'model', displayName: 'Model', type: 'select', required: false, default: 'gpt-4o-mini', options: MODEL_OPTIONS },
  ],
  execute: async (ctx) => {
    const lengthMap: Record<string, string> = {
      sentence: 'in exactly one sentence',
      short: 'in a short paragraph',
      detailed: 'in a detailed multi-paragraph summary',
    };
    const length = lengthMap[String(ctx.config.length ?? 'short')] ?? lengthMap.short;
    const model = String(ctx.config.model ?? 'gpt-4o-mini');
    const openai = client();
    const out: NodeDataItem[] = [];
    for (const item of ctx.input.length ? ctx.input : [{ json: {} }]) {
      const text = ctx.config.text ? String(ctx.config.text) : JSON.stringify(item.json);
      const completion = await openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: `Summarize the following text ${length}.` },
          { role: 'user', content: text },
        ],
      });
      out.push({ json: { ...item.json, summary: completion.choices[0]?.message?.content ?? '' } });
    }
    return { main: out };
  },
};
