// HealthHire: job-search copilot for healthcare students and new grads. Runs on its own; no other tools needed.
// Everything runs on your computer. Nothing is sent anywhere.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeJob, formatJob } from './analyze.mjs';
import { classifyCapExempt } from './capexempt.mjs';
import { optClock } from './opt.mjs';
import { readResume } from './resume.mjs';
import { parseCsv, pick, COLUMNS, toCsv } from './csv.mjs';
import { loadConfig, saveConfig, optSettings, configFile } from './config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(path.join(HERE, '..', 'package.json'), 'utf8')).version;

const help = () => `HealthHire ${VERSION}: job-search copilot for healthcare students and new grads

  healthhire setup                         one-time: your resume, and visa details if you are on F-1 / OPT
  healthhire check <job.txt>               check one job post (or run with no file and paste it in)
       --company "Name"  --title "Role"  --resume <file>  --visa  --json
  healthhire jobs <jobs.csv>               rank a list of jobs (columns: company, title, location, url, description)
       --out ranked.csv  --top 20  --json
  healthhire company "Employer name"       what HealthHire knows about an employer
  healthhire opt                           your OPT clock (F-1 / OPT students)
  healthhire config                        show your settings and where they are saved

Your resume: .docx, .txt or .md. Settings: ${configFile()}
Leads, not legal advice: confirm visa questions with HR and your DSO.`;

// Per-run state, so run() can be called many times (the tests do).
let argv = [], positional = [], out = console.log, SINK = s => process.stdout.write(s), STDIN = process.stdin;
let stdinBuf = '', stdinEnded = false, stdinOn = false, waiters = [];
const flag = n => argv.includes(n);
const opt = n => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : undefined; };
const VALUE_FLAGS = new Set(['--company', '--title', '--resume', '--out', '--top']);

// run(['check', 'job.txt']) -> writes to io.write (default: the terminal). io.stdin: a readable stream.
export async function run(args, io = {}) {
  argv = args;
  positional = argv.filter((a, i) => !a.startsWith('--') && !VALUE_FLAGS.has(argv[i - 1]));
  SINK = io.write || (s => process.stdout.write(s));
  out = (...a) => SINK(a.join(' ') + '\n');
  STDIN = io.stdin || process.stdin;
  stdinBuf = ''; stdinEnded = false; stdinOn = false; waiters = [];
  return main();
}

const print = o => out(JSON.stringify(o, null, 2));

// --- stdin helpers (no readline, so this stays dependency-free) ---
function startStdin() {
  if (stdinOn) return; stdinOn = true;
  STDIN.setEncoding('utf8');
  STDIN.on('data', d => { stdinBuf += d; flush(); });
  STDIN.on('end', () => { stdinEnded = true; flush(); });
}
function flush() {
  while (waiters.length) {
    const i = stdinBuf.indexOf('\n');
    if (i === -1 && !stdinEnded) return;
    const line = i === -1 ? stdinBuf : stdinBuf.slice(0, i);
    stdinBuf = i === -1 ? '' : stdinBuf.slice(i + 1);
    waiters.shift()(line.trim());
  }
}
function ask(q, current = '') {
  SINK(`${q}${current !== '' ? ` [${current}]` : ''}: `);
  startStdin();
  return new Promise(res => { waiters.push(a => res(a === '' ? String(current) : a)); flush(); });
}
function readAllStdin() {
  return new Promise(res => {
    let t = ''; STDIN.setEncoding('utf8');
    STDIN.on('data', d => (t += d)); STDIN.on('end', () => res(t));
  });
}

function resumeText(cfg) {
  const f = opt('--resume') || cfg.resume;
  if (!f) return '';
  const p = path.resolve(f.replace(/^~(?=\/)/, process.env.HOME || '~'));
  if (!existsSync(p)) throw new Error(`Resume not found: ${p}. Run "healthhire setup" or pass --resume <file>.`);
  return readResume(p);
}

async function setup() {
  const c = loadConfig();
  out('HealthHire setup. Press Enter to keep the value in [brackets]. Saved only on this computer.\n');
  c.resume = await ask('Path to your resume (.docx, .txt or .md)', c.resume);
  if (c.resume) {
    try { const t = resumeText(c); out(`  ✓ read ${t.split(/\s+/).length} words from your resume`); }
    catch (e) { out(`  ⚠ ${e.message}`); }
  }
  const v = await ask('Are you on F-1 / OPT, or will you need visa sponsorship? (y/n)', c.needs_sponsorship ? 'y' : 'n');
  c.needs_sponsorship = /^y/i.test(v);
  if (c.needs_sponsorship) {
    out('\nOPT details (optional; leave blank if unsure, and check your EAD card, SEVP portal or DSO):');
    const o = c.opt;
    o.opt_start = await ask('  OPT start date (YYYY-MM-DD)', o.opt_start);
    o.opt_end = await ask('  OPT end date (YYYY-MM-DD)', o.opt_end);
    o.unemployment_days_used = await ask('  Unemployment days used so far', o.unemployment_days_used);
    if (o.unemployment_days_used !== '') o.unemployment_days_as_of = await ask('  ...as of which date (YYYY-MM-DD)', o.unemployment_days_as_of);
    o.currently_employed = yn(await ask('  Currently employed on OPT? (y/n)', ynShow(o.currently_employed)));
    o.stem_eligible = yn(await ask('  Is your degree STEM-eligible? (y/n, blank if unsure)', ynShow(o.stem_eligible)));
    o.on_stem_opt = yn(await ask('  Already on the STEM OPT extension? (y/n)', ynShow(o.on_stem_opt)));
  }
  saveConfig(c);
  out(`\n✓ Saved to ${configFile()}\nNext: healthhire check <job.txt>   or   healthhire jobs <jobs.csv>`);
  STDIN.pause();
}
const yn = s => (/^y/i.test(s) ? true : /^n/i.test(s) ? false : '');
const ynShow = v => (v === true ? 'y' : v === false ? 'n' : '');

async function check(cfg) {
  const file = positional[1];
  let text;
  if (file && file !== '-') {
    if (!existsSync(file)) throw new Error(`Job post file not found: ${file}`);
    text = /\.docx$/i.test(file) ? readResume(file) : readFileSync(file, 'utf8');
  } else {
    if (STDIN.isTTY) out('Paste the job post, then press Enter and Ctrl-D:\n');
    text = await readAllStdin();
  }
  const visa = flag('--visa') || cfg.needs_sponsorship;
  const r = analyzeJob({ company: opt('--company') || '', title: opt('--title') || '', text, resumeText: resumeText(cfg), needsSponsorship: visa });
  if (flag('--json')) return print(r);
  out(formatJob(r, { visa, title: opt('--title') || '' }));
  if (!cfg.resume && !opt('--resume')) out('\nTip: run "healthhire setup" to add your resume and see your credential gaps.');
}

function jobs(cfg) {
  const file = positional[1];
  if (!file || !existsSync(file)) throw new Error('Give a CSV file: healthhire jobs <jobs.csv>');
  const rows = parseCsv(readFileSync(file, 'utf8'));
  const visa = flag('--visa') || cfg.needs_sponsorship;
  const cv = resumeText(cfg);
  const ranked = rows.map(row => {
    const company = pick(row, COLUMNS.company), title = pick(row, COLUMNS.title);
    const description = pick(row, COLUMNS.description);
    const r = analyzeJob({ company, title, text: `${title}\n${description}`, resumeText: cv, needsSponsorship: visa });
    return {
      fit: r.fit.score, verdict: r.fit.verdict, company, title,
      location: pick(row, COLUMNS.location), url: pick(row, COLUMNS.url),
      warnings: r.signals.filter(s => s.level === 'blocker' || s.level === 'warning').map(s => s.label).join('; '),
      missing: r.credentials.missingRequired.join('; '),
      ...(visa ? { visa: r.capExempt.verdict } : {}),
      has_description: description ? 'yes' : 'no',
    };
  }).sort((a, b) => b.fit - a.fit);
  if (opt('--out')) { writeFileSync(opt('--out'), toCsv(ranked)); out(`✓ Wrote ${ranked.length} ranked jobs to ${opt('--out')}`); }
  if (flag('--json')) return print(ranked);
  const top = Number(opt('--top') || 25);
  out(`${ranked.length} jobs ranked${visa ? ' (visa leads on)' : ''}. Top ${Math.min(top, ranked.length)}:\n`);
  for (const r of ranked.slice(0, top)) {
    out(`  ${String(r.fit).padStart(3)}  ${r.verdict.padEnd(14)} ${r.company} | ${r.title}${r.location ? ' | ' + r.location : ''}${visa && r.visa !== 'unknown' ? `  [visa: ${r.visa}]` : ''}`);
    if (r.warnings) out(`       ⚠ ${r.warnings}`);
  }
  if (ranked.some(r => r.has_description === 'no')) out('\nSome rows have no description column, so they are judged from the title and employer only. Use "healthhire check" on the full post before applying.');
}

async function main() {
  const cmd = positional[0];
  if (!cmd || cmd === 'help' || flag('--help') || flag('-h')) return out(help());
  if (cmd === 'version' || flag('--version')) return out(VERSION);
  if (cmd === 'setup' || cmd === 'init') return setup();
  const cfg = loadConfig();
  if (cmd === 'check') return check(cfg);
  if (cmd === 'jobs') return jobs(cfg);
  if (cmd === 'company') {
    const r = classifyCapExempt({ company: positional.slice(1).join(' ') });
    if (flag('--json')) return print(r);
    return out(`${r.label}\n${[...r.evidence, ...r.notes].map(x => '  - ' + x).join('\n')}\n  ${r.advice}`);
  }
  if (cmd === 'opt') {
    const r = optClock(optSettings(cfg));
    if (flag('--json')) return print(r);
    for (const f of r.facts) out('  ' + f);
    for (const w of r.warnings) out('  ⚠ ' + w.replace(/under healthhire in config\/plugins\.yml/, 'with "healthhire setup"'));
    if (r.advice) out('  ' + r.advice);
    return;
  }
  if (cmd === 'config') return out(`${configFile()}\n${JSON.stringify(cfg, null, 2)}`);
  out(`Unknown command "${cmd}".\n\n${help()}`);
  process.exitCode = 1;
}

