#!/usr/bin/env node
// capexempt-health: cap-exempt lead, healthcare JD signals, credential gaps, and the OPT clock.
// Everything runs locally. Nothing is sent anywhere.
//
//   node plugins.local/capexempt-health/check.mjs job --company "<employer>" --jd <file> [--json]
//   node plugins.local/capexempt-health/check.mjs company "<employer>" [--json]
//   node plugins.local/capexempt-health/check.mjs pipeline [--json]      (tags every pending pipeline job)
//   node plugins.local/capexempt-health/check.mjs opt [--json]
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyCapExempt } from './lib/capexempt.mjs';
import { scanSignals } from './lib/signals.mjs';
import { credentialGaps } from './lib/credentials.mjs';
import { optClock } from './lib/opt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.CAREER_OPS_ROOT || path.resolve(HERE, '..', '..');
const read = p => (existsSync(p) ? readFileSync(p, 'utf8') : '');

async function settings() {
  const text = read(path.join(ROOT, 'config', 'plugins.yml'));
  if (!text) return {};
  return readSettingsBlock(text);
}

// Dependency-free reader for plugins.capexempt-health.settings (simple `key: value` lines only).
export function readSettingsBlock(text) {
  const lines = text.split('\n');
  const start = lines.findIndex(l => /^\s*capexempt-health:\s*(#.*)?$/.test(l));
  if (start === -1) return {};
  const indent = lines[start].match(/^\s*/)[0].length;
  const out = {};
  let inSettings = false, settingsIndent = Infinity;
  for (const line of lines.slice(start + 1)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const ind = line.match(/^\s*/)[0].length;
    if (ind <= indent) break;
    if (/^\s*settings:\s*(#.*)?$/.test(line)) { inSettings = true; settingsIndent = ind; continue; }
    if (!inSettings || ind <= settingsIndent) continue;
    const m = line.match(/^\s*([\w-]+):\s*(.*?)\s*(#.*)?$/);
    if (!m) continue;
    let v = m[2].replace(/^["']|["']$/g, '');
    out[m[1]] = v === 'true' ? true : v === 'false' ? false : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
  }
  return out;
}

function candidateText() {
  return [read(path.join(ROOT, 'cv.md')), read(path.join(ROOT, 'config', 'profile.yml'))].join('\n');
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const JSON_OUT = process.argv.includes('--json');
const print = obj => console.log(JSON.stringify(obj, null, 2));

const ORDER = { stated: 0, likely: 1, possible: 2, maybe: 3, unknown: 4, 'stated-not-exempt': 5 };

async function main() {
  const cmd = process.argv[2];
  if (cmd === 'company') {
    const r = classifyCapExempt({ company: process.argv[3] || '' });
    return JSON_OUT ? print(r) : console.log(`${r.label}\n${[...r.evidence, ...r.notes].map(x => '  - ' + x).join('\n')}\n  ${r.advice}`);
  }
  if (cmd === 'job') {
    const company = arg('--company') || '';
    const jdPath = arg('--jd');
    const text = jdPath ? read(path.resolve(jdPath)) : '';
    if (jdPath && !text) throw new Error(`Job description file not found: ${jdPath}`);
    const out = {
      company,
      capExempt: classifyCapExempt({ company, text }),
      ...scanSignals(text),
      credentials: credentialGaps(text, candidateText()),
    };
    if (JSON_OUT) return print(out);
    console.log(`\n${company || '(company not given)'}`);
    console.log(`  Cap-exempt: ${out.capExempt.label}`);
    for (const e of [...out.capExempt.evidence, ...out.capExempt.notes]) console.log(`    - ${e}`);
    const order = { blocker: 0, warning: 1, good: 2, info: 3 };
    for (const s of out.signals.sort((a, b) => order[a.level] - order[b.level])) console.log(`  [${s.level}] ${s.label}: "${s.evidence}"`);
    if (out.minYearsAsked != null) console.log(`  Experience asked: up to ${out.minYearsAsked}+ years`);
    if (out.pay) console.log(`  Pay: ${out.pay.low}–${out.pay.high} per ${out.pay.unit} (≈ $${out.pay.yearlyEstimate[0].toLocaleString()}–$${out.pay.yearlyEstimate[1].toLocaleString()}/yr)`);
    const c = out.credentials;
    if (c.missingRequired.length) console.log(`  Missing (required): ${c.missingRequired.join(', ')}`);
    if (c.missingPreferred.length) console.log(`  Missing (preferred/mentioned): ${c.missingPreferred.join(', ')}`);
    if (c.matched.length) console.log(`  You have: ${c.matched.join(', ')}`);
    console.log(`  ${out.capExempt.advice}`);
    return;
  }
  if (cmd === 'pipeline') {
    const text = read(path.join(ROOT, 'data', 'pipeline.md'));
    const pending = text.split('\n## Processed')[0].split('\n').filter(l => l.startsWith('- [ ]'));
    const rows = pending.map(l => {
      const p = l.slice(6).split(' | ').map(s => s.trim());
      return { url: p[0], company: p[1] || '', title: p[2] || '', location: p[3] || '', cap: classifyCapExempt({ company: p[1] || '' }) };
    }).sort((a, b) => ORDER[a.cap.verdict] - ORDER[b.cap.verdict]);
    if (JSON_OUT) return print(rows.map(r => ({ ...r, cap: r.cap.verdict, evidence: r.cap.evidence })));
    const counts = rows.reduce((m, r) => ((m[r.cap.verdict] = (m[r.cap.verdict] || 0) + 1), m), {});
    console.log(`Pending pipeline jobs: ${rows.length}  ->  ${Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(', ')}\n`);
    for (const r of rows.filter(r => r.cap.verdict !== 'unknown')) {
      console.log(`  [${r.cap.verdict}] ${r.company} | ${r.title} | ${r.location}`);
    }
    console.log('\nCap-exempt here is judged from the employer name only. Run `job --jd` on a saved posting for more evidence.');
    return;
  }
  if (cmd === 'opt') {
    const r = optClock(await settings());
    if (JSON_OUT) return print(r);
    for (const f of r.facts) console.log('  ' + f);
    for (const w of r.warnings) console.log('  ⚠ ' + w);
    if (r.advice) console.log('  ' + r.advice);
    return;
  }
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 9).join('\n').replace(/^\/\/ ?/gm, ''));
}

main().catch(e => { console.error(JSON.stringify({ error: e.message })); process.exit(1); });
