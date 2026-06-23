import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import OpenAI from 'openai';
import { listSerializableNodes } from '@flowforge/node-sdk';
import { ApiErrorCode, type AiDiagnosisResult } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';

export type BuildEvent =
  | { type: 'status'; message: string }
  | { type: 'token'; value: string }
  | { type: 'workflow'; workflow: unknown }
  | { type: 'error'; message: string }
  | { type: 'done' };

/** AI features backed by OpenAI: workflow builder (streamed), error diagnosis, and next-node suggestions. */
@Injectable()
export class AiService {
  private client?: OpenAI;
  constructor(private readonly prisma: PrismaService) {}

  private openai(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new InternalServerErrorException({
        code: ApiErrorCode.INTERNAL_ERROR,
        message: 'OPENAI_API_KEY is not configured.',
      });
    }
    if (!this.client) {
      this.client = new OpenAI({ apiKey });
    }
    return this.client;
  }

  private nodeCatalog(): string {
    return JSON.stringify(
      listSerializableNodes().map((n) => ({
        type: n.type,
        displayName: n.displayName,
        category: n.category,
        properties: n.properties.map((p) => p.name),
      })),
    );
  }

  /** Streams the GPT-4o workflow generation: raw tokens for progress, then the parsed workflow. */
  async buildStream(prompt: string, onEvent: (event: BuildEvent) => void): Promise<void> {
    const system = `You are FlowForge's AI workflow builder. Convert the user's request into a workflow definition.
Available node types (use ONLY these): ${this.nodeCatalog()}
Respond ONLY with valid JSON matching:
{ "name": string, "description": string, "explanation": string,
  "nodes": [{ "id": string, "type": string, "position": {"x": number, "y": number}, "data": { "label": string, "config": object } }],
  "edges": [{ "id": string, "source": string, "target": string, "sourceHandle": string }] }
All node "type" values must be from the available list. Fill realistic config values. Lay nodes left-to-right (x increasing).`;

    onEvent({ type: 'status', message: 'Generating workflow with GPT-4o...' });
    const stream = await this.openai().chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      stream: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    });

    let content = '';
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? '';
      if (delta) {
        content += delta;
        onEvent({ type: 'token', value: delta });
      }
    }

    try {
      onEvent({ type: 'workflow', workflow: JSON.parse(content) });
    } catch {
      onEvent({ type: 'error', message: 'Model returned invalid workflow JSON.' });
    }
    onEvent({ type: 'done' });
  }

  async diagnose(orgId: string, executionId: string): Promise<AiDiagnosisResult> {
    const execution = await this.prisma.execution.findFirst({
      where: { id: executionId, orgId },
      include: { nodeRuns: true, workflow: true },
    });
    if (!execution) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Execution not found.' });
    }
    const failed = execution.nodeRuns.find((n) => n.status === 'ERROR');
    const completion = await this.openai().chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            "You are FlowForge's error diagnosis AI. Analyze the workflow failure and respond ONLY with JSON: { diagnosis, rootCause, fix, prevention }. Be specific and actionable.",
        },
        {
          role: 'user',
          content: `Workflow: ${execution.workflow.name}
Failed node: ${failed?.nodeName ?? 'unknown'} (type: ${failed?.nodeType ?? 'unknown'})
Error: ${failed?.errorMessage ?? execution.errorMessage ?? 'unknown'}
Input data: ${JSON.stringify(failed?.inputData ?? {})}`,
        },
      ],
    });
    const json = safeJson(completion.choices[0]?.message?.content);
    return {
      diagnosis: str(json.diagnosis),
      rootCause: str(json.rootCause),
      fix: str(json.fix),
      prevention: str(json.prevention),
    };
  }

  async suggestNext(
    currentNodes: unknown[],
    lastNodeType: string,
  ): Promise<{ suggestions: { type: string; reason: string }[] }> {
    const available = listSerializableNodes().map((n) => n.type);
    const completion = await this.openai().chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Suggest the 3 most useful next node types for a workflow. Available types (use ONLY these): ${JSON.stringify(
            available,
          )}. Respond ONLY with JSON: { "suggestions": [{ "type": string, "reason": string }] }.`,
        },
        {
          role: 'user',
          content: `Current nodes: ${JSON.stringify(currentNodes).slice(0, 2000)}. Last node type: ${lastNodeType || 'none'}.`,
        },
      ],
    });
    const json = safeJson(completion.choices[0]?.message?.content);
    const raw = Array.isArray(json.suggestions) ? json.suggestions : [];
    const suggestions = raw
      .slice(0, 3)
      .map((s) => ({ type: str((s as { type?: unknown }).type), reason: str((s as { reason?: unknown }).reason) }));
    return { suggestions };
  }
}

function safeJson(content: string | null | undefined): Record<string, unknown> {
  try {
    return content ? (JSON.parse(content) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
