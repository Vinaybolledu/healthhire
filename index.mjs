// @ts-check
// capexempt-health: a career-ops plugin for international students seeking US healthcare jobs.
// It finds no jobs itself. Its real surface is the local CLI (check.mjs) plus skill.md, which the agent uses
// during evaluations. The ingest hook exists because the engine requires one; it reports the OPT clock and
// how many pending pipeline jobs are likely cap-exempt, and returns no jobs.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { classifyCapExempt } from './lib/capexempt.mjs';
import { optClock } from './lib/opt.mjs';

export default {
  async ingest(ctx) {
    // career-ops passes the plugin's whole config block (minus `enabled`); our dates live under `settings:`.
    const s = ctx.settings?.settings || ctx.settings || {};
    const clock = optClock(s);
    for (const f of clock.facts) ctx.log(`OPT: ${f}`);
    for (const w of clock.warnings) ctx.log(`OPT warning: ${w}`);
    const pipe = path.join(ctx.dataRoot || process.cwd(), 'data', 'pipeline.md');
    if (existsSync(pipe)) {
      const pending = readFileSync(pipe, 'utf8').split('\n## Processed')[0].split('\n').filter(l => l.startsWith('- [ ]'));
      const likely = pending.filter(l => classifyCapExempt({ company: (l.slice(6).split(' | ')[1] || '').trim() }).verdict === 'likely').length;
      ctx.log(`Cap-exempt leads: ${likely} of ${pending.length} pending jobs. Details: node plugins.local/capexempt-health/check.mjs pipeline`);
    }
    return [];
  },
};
