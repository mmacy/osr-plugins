// A small client for the bxapi HTTP interface. It needs only Node's built-in fetch.

export class ApiError extends Error {
  constructor(message, { status, problem, method, path } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    this.method = method;
    this.path = path;
  }
}

const fieldOf = (loc) => (loc ?? []).filter((part) => typeof part === 'string').slice(-1)[0] ?? 'the request';

/** Explain an HTTP problem document in a sentence or two, with the next step. */
export function describeProblem(error) {
  const p = error.problem;
  if (error.status === undefined) return error.message;
  if (p && typeof p === 'object') {
    // A command that fails validation: say what is missing or wrong in words, with no request path or status code.
    if (p.code === 'validation_error' && Array.isArray(p.errors) && p.errors.length && /\/commands/.test(error.path ?? '')) {
      const first = p.errors[0].loc ?? [];
      const type = first[0] === 'body' && first.length >= 3 ? first[1] : null;
      const missing = p.errors.filter((e) => e.type === 'missing' || /^Field required/i.test(e.msg ?? '')).map((e) => fieldOf(e.loc));
      const wrong = p.errors.filter((e) => !(e.type === 'missing' || /^Field required/i.test(e.msg ?? '')));
      const name = type ? `The command ${type}` : 'The command';
      const parts = [];
      if (missing.length) parts.push(`${name} needs ${missing.join(' and ')}.`);
      for (const e of wrong.slice(0, 4)) parts.push(`${name}: ${fieldOf(e.loc)}: ${e.msg}`);
      parts.push(`Next: \`help ${type ?? '<command_type>'}\` lists each field and what it takes.`);
      return parts.join('\n');
    }
    const parts = [`The server refused ${error.method} ${error.path} (${error.status} ${p.code ?? ''}): ${p.detail ?? ''}`.trim()];
    if (Array.isArray(p.errors) && p.errors.length) {
      parts.push(...p.errors.slice(0, 5).map((e) => `  ${(e.loc ?? []).join('.')}: ${e.msg}`));
      parts.push('Next: check the command with `help <command_type>`; it lists each field and what it takes.');
    }
    if (Array.isArray(p.rejections) && p.rejections.length) {
      parts.push(...p.rejections.map((r) => `  ${r.code} ${JSON.stringify(r.params ?? {})}`));
    }
    if (p.code === 'not_found' && /\/sessions\//.test(error.path ?? '')) parts.push('Next: the game may have ended or been deleted. Start a new game with `new`, in a slot of your own.');
    else if (p.code === 'not_found' && /\/rules\/commands\//.test(error.path ?? '')) parts.push('Next: `help --all` lists every command name.');
    return parts.join('\n');
  }
  return `The server refused ${error.method} ${error.path} (${error.status}): ${String(error.problem).slice(0, 400)}`;
}

export function createClient(baseUrl, { onFirstUse } = {}) {
  const base = baseUrl.replace(/\/+$/, '');
  let used = false;
  async function request(method, path, body) {
    if (!used) {
      used = true;
      onFirstUse?.(base);
    }
    let response;
    try {
      response = await fetch(base + path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (cause) {
      throw new ApiError(
        `Cannot reach the game server at ${base} (${cause?.cause?.code ?? cause.message}). ` +
          'Start a bxapi server, then pass --url <address> or set BXAPI_URL.',
        { method, path },
      );
    }
    const text = await response.text();
    let parsed = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // Not JSON: keep the text.
    }
    if (!response.ok) throw new ApiError(`${method} ${path} failed with ${response.status}`, { status: response.status, problem: parsed, method, path });
    return parsed;
  }
  return { base, request, get: (p) => request('GET', p), post: (p, b) => request('POST', p, b), del: (p) => request('DELETE', p) };
}
