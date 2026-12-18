import { describe, expect, it } from '@jest/globals';
import { buildExpressionContext, evaluateExpression, resolveNodeProperties } from './expressions';

const ctx = buildExpressionContext({
  items: [
    { json: { name: 'Anshul', email: 'a@example.com', items: [{ id: 1 }, { id: 2 }, { id: 3 }] } },
    { json: { name: 'Bob', email: 'b@example.com', items: [] } },
  ],
  nodeOutputs: {
    'HTTP Request': [{ json: { status: 200 } }, { json: { status: 201 } }],
  },
  // Only FLOWFORGE_PUBLIC_-prefixed vars are exposed; secrets are filtered out.
  env: { FLOWFORGE_PUBLIC_API_BASE: 'https://api.test', OPENAI_API_KEY: 'sk-secret' },
});

describe('evaluateExpression', () => {
  it('returns the raw value for a single-expression template', () => {
    expect(evaluateExpression('{{ $json.name }}', ctx)).toBe('Anshul');
    // Raw value preserves type — a number stays a number, not "3".
    expect(evaluateExpression('{{ $json.items.length }}', ctx)).toBe(3);
    expect(evaluateExpression('{{ $json.items.map(i => i.id) }}', ctx)).toEqual([1, 2, 3]);
  });

  it('interpolates mixed text + expressions into a string', () => {
    expect(evaluateExpression('Hi {{ $json.name }} <{{ $json.email }}>', ctx)).toBe(
      'Hi Anshul <a@example.com>',
    );
    // $input + $node accessors and string passthrough.
    expect(evaluateExpression('{{ $input.all().length }} items', ctx)).toBe('2 items');
    expect(evaluateExpression('{{ $node["HTTP Request"].json.status }}', ctx)).toBe(200);
    expect(evaluateExpression('no expressions here', ctx)).toBe('no expressions here');
  });

  it('throws a clear error (including the template) when an expression fails', () => {
    expect(() => evaluateExpression('{{ $json.missing.deep }}', ctx)).toThrow(/Expression failed/);
    expect(() => evaluateExpression('{{ totally invalid ( }}', ctx)).toThrow(/Expression failed/);
  });

  it('resolveNodeProperties walks nested objects and arrays', () => {
    const resolved = resolveNodeProperties(
      {
        url: '{{ $env.FLOWFORGE_PUBLIC_API_BASE }}/users',
        body: { greeting: 'Hello {{ $json.name }}', count: '{{ $json.items.length }}' },
        tags: ['{{ $json.email }}', 'static'],
        keep: 42,
      },
      ctx,
    );
    expect(resolved).toEqual({
      url: 'https://api.test/users',
      body: { greeting: 'Hello Anshul', count: 3 },
      tags: ['a@example.com', 'static'],
      keep: 42,
    });
  });

  it('does not expose non-public (secret) env vars', () => {
    expect(ctx.$env.FLOWFORGE_PUBLIC_API_BASE).toBe('https://api.test');
    expect(ctx.$env.OPENAI_API_KEY).toBeUndefined();
  });
});
