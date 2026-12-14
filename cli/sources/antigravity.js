import path from 'node:path';
import { addRow, dayOf } from '../day.js';
import { exists, HOME, readJsonl, walk } from '../fs-util.js';

export default {
  id: 'antigravity',
  name: 'Antigravity',
  detect() {
    const root = path.join(HOME, '.gemini', 'antigravity', 'brain');
    return exists(root) ? [root] : [];
  },
  // Each conversation has brain/<id>/.system_generated/logs/transcript_full.jsonl
  // (the chunks/ folder repeats it). `input_tokens` already excludes cache reads.
  collect(rows, dirs) {
    const seen = new Set();
    let count = 0;
    for (const dir of dirs) {
      for (const file of walk(dir, (n) => n === 'transcript_full.jsonl')) {
        const conversation = path.basename(path.resolve(file, '..', '..', '..'));
        for (const s of readJsonl(file)) {
          if (!s.created_at || (s.input_tokens == null && s.output_tokens == null)) continue;
          const key = `${conversation}|${s.step_index}`;
          if (seen.has(key)) continue;
          seen.add(key);
          addRow(rows, {
            date: dayOf(Date.parse(s.created_at)),
            source: 'antigravity',
            model: `google/${s.model || 'gemini'}`,
            usage: {
              input: s.input_tokens || 0,
              output: s.output_tokens || 0,
              reasoning: s.thinking_tokens || 0,
              cacheRead: s.cache_read_tokens || 0,
            },
          });
          count += 1;
        }
      }
    }
    return count;
  },
};
