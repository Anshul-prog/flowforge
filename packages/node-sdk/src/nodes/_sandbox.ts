import vm from 'node:vm';

/** Evaluates a boolean expression against an item's json (`$json` / `$`). */
export function evalCondition(expression: string, json: Record<string, unknown>): boolean {
  try {
    const context = vm.createContext({ $json: json, $: json });
    return Boolean(vm.runInContext(expression, context, { timeout: 1000 }));
  } catch {
    return false;
  }
}

/**
 * Runs user JavaScript with `$input` / `$json` in scope and a timeout.
 *
 * NOTE: node:vm is used because isolated-vm (a native addon) is blocked by this
 * machine's Application Control policy. `vm` is NOT a hardened security boundary
 * and cannot enforce the 128MB memory cap — for untrusted multi-tenant code, run
 * isolated-vm or a worker_threads isolate on a host that permits native addons.
 */
export function runUserCode(
  code: string,
  $input: unknown[],
  timeoutMs: number,
  log: (message: string) => void,
): unknown {
  const sandbox: Record<string, unknown> = {
    $input,
    $json: $input[0] ?? {},
    console: { log: (...args: unknown[]) => log(args.map(stringify).join(' ')) },
    result: undefined,
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(`"use strict"; result = (function(){ ${code}\n })();`, context, {
    timeout: timeoutMs,
  });
  return sandbox.result;
}

function stringify(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}
