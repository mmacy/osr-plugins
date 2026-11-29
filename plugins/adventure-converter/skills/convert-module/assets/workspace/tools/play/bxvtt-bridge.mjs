// Runs under tsx, from inside a bxvtt checkout, so that it can import bxvtt's TypeScript text module.
// It reads a JSON array of jobs on stdin and writes a JSON array of results on stdout. play.mjs starts it.
//
//   { "kind": "events", "events": [...], "messages": [...], "view": {...}, "before": {...}, "only": "player" | "all" }
//   { "kind": "rejections", "rejections": [...], "view": {...} }
import { pathToFileURL } from 'node:url';

const checkout = process.argv[2];
const text = await import(pathToFileURL(`${checkout}/packages/shared/src/text/index.ts`).href);
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const jobs = JSON.parse(Buffer.concat(chunks).toString('utf8') || '[]');

const results = jobs.map((job) => {
  if (job.kind === 'ping') return { ok: true };
  const before = job.before ? text.contextFromPlayerView(job.before) : undefined;
  const ctx = text.contextFromPlayerView(job.view ?? {}, before);
  if (job.kind === 'events') {
    const lines = text.describeEvents(job.events ?? [], ctx, {
      ...(job.only === 'player' ? { only: 'player' } : {}),
      messages: job.messages,
    });
    return lines.map((line) => ({ text: line.text, detail: line.detail ?? '', visibility: line.visibility ?? 'player' }));
  }
  if (job.kind === 'rejections') return text.describeRejections(job.rejections ?? [], ctx);
  return [];
});
process.stdout.write(JSON.stringify(results));
