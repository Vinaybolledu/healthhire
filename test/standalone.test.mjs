// Tests for standalone mode: resume reading, CSV, fit score, config. Run: node test/standalone.test.mjs
import { strict as assert } from 'node:assert';
import { readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { Readable } from 'node:stream';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { docxText, readResume } from '../lib/resume.mjs';
import { parseCsv, pick, COLUMNS, toCsv } from '../lib/csv.mjs';
import { analyzeJob } from '../lib/analyze.mjs';
import { run } from '../lib/cli.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EX = p => path.join(ROOT, 'examples', p);
const TESTS = []; const test = (n, f) => TESTS.push([n, f]);

// Build a tiny real .docx (zip with one deflated entry) to test the reader.
function makeDocx(xml) {
  const name = Buffer.from('word/document.xml');
  const data = zlib.deflateRawSync(Buffer.from(xml));
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(xml.length, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20); central.writeUInt32LE(xml.length, 24); central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  const cdStart = local.length + name.length + data.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length + name.length, 12); eocd.writeUInt32LE(cdStart, 16);
  return Buffer.concat([local, name, data, central, name, eocd]);
}

test('docx: reads paragraphs, tabs and entities', () => {
  const xml = '<w:document><w:body><w:p><w:r><w:t>Skills: SQL &amp; Tableau</w:t></w:r></w:p><w:p><w:r><w:t>REDCap</w:t><w:tab/><w:t>Epic</w:t></w:r></w:p></w:body></w:document>';
  assert.equal(docxText(makeDocx(xml)), 'Skills: SQL & Tableau\nREDCap\tEpic');
});

test('resume: pdf gives a helpful error', () => {
  assert.throws(() => readResume('cv.pdf'), /Save As/);
});

test('csv: quotes, commas and column names', () => {
  const rows = parseCsv('Company,Job Title,Apply URL\n"Acme, Inc.","Analyst ""I""",https://x\n');
  assert.equal(pick(rows[0], COLUMNS.company), 'Acme, Inc.');
  assert.equal(pick(rows[0], COLUMNS.title), 'Analyst "I"');
  assert.equal(pick(rows[0], COLUMNS.url), 'https://x');
  assert.deepEqual(parseCsv(toCsv(rows)), rows);
});

test('fit: citizenship blocker sinks the score', () => {
  const r = analyzeJob({ company: 'X', text: 'Must be a U.S. citizen. SQL required.' });
  assert.ok(r.fit.score < 35, String(r.fit.score));
});

test('fit: matching resume beats no resume, missing required lowers it', () => {
  const jd = readFileSync(EX('job-post.txt'), 'utf8');
  const cv = readFileSync(EX('resume-sample.md'), 'utf8');
  const withCv = analyzeJob({ company: 'Riverside Example Medical Center', text: jd, resumeText: cv });
  const noCv = analyzeJob({ company: 'Riverside Example Medical Center', text: jd });
  assert.ok(withCv.fit.score > noCv.fit.score);
  assert.ok(withCv.credentials.matched.includes('SQL'));
  const weak = analyzeJob({ company: 'X', text: 'SAS required. SPSS required. Stata required.', resumeText: 'Excel' });
  assert.ok(weak.fit.reasons.some(r => /missing 3 required/.test(r)));
});

test('fit: senior titles score lower than entry-level ones', () => {
  const a = analyzeJob({ company: 'X', title: 'Clinical Research Coordinator I', text: '' });
  const b = analyzeJob({ company: 'X', title: 'EMR Analyst II', text: '' });
  const c = analyzeJob({ company: 'X', title: 'Senior Data Analyst', text: '' });
  assert.ok(a.fit.score > b.fit.score && b.fit.score > c.fit.score, [a, b, c].map(r => r.fit.score).join(' '));
  assert.ok(analyzeJob({ company: 'X', title: 'Clinical Research Data Manager I', text: '' }).fit.reasons.some(r => /entry/.test(r)));
  assert.ok(analyzeJob({ company: 'X', title: 'Practice Manager', text: '' }).fit.reasons.some(r => /senior/.test(r)));
  assert.equal(analyzeJob({ company: 'X', title: 'Research Assistant', text: '' }).fit.reasons.some(r => /entry/.test(r)), true);
});

test('fit: visa only counts when the user needs sponsorship', () => {
  const jd = 'We do not sponsor visas. SQL required.';
  const a = analyzeJob({ company: 'X', text: jd, needsSponsorship: false });
  const b = analyzeJob({ company: 'X', text: jd, needsSponsorship: true });
  assert.ok(b.fit.score < a.fit.score);
  const c = analyzeJob({ company: 'Boston University', text: 'Research analyst.', needsSponsorship: true });
  assert.ok(c.fit.reasons.some(r => /cap-exempt/.test(r)));
});

// Run the CLI in-process with its own settings folder and capture what it prints.
async function cli(home, args, input) {
  process.env.HEALTHHIRE_HOME = home;
  let text = '';
  await run(args, { write: s => (text += s), stdin: input == null ? undefined : Readable.from([input]) });
  return text;
}

test('cli: check, jobs and company run with their own settings folder', async () => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'healthhire-'));
  assert.match(await cli(home, ['help']), /healthhire setup/);
  const out = await cli(home, ['check', EX('job-post.txt'), '--company', 'Riverside Example Medical Center', '--resume', EX('resume-sample.md')]);
  assert.match(out, /Fit: \d+\/100/);
  assert.match(out, /You have: .*SQL/);
  assert.doesNotMatch(out, /Visa:/);                      // visa section only when asked
  assert.match(await cli(home, ['check', EX('job-post.txt'), '--visa']), /Visa:/);
  assert.match(await cli(home, ['check', '-', '--company', 'X'], 'Must be a U.S. citizen.'), /citizenship/);
  const ranked = JSON.parse(await cli(home, ['jobs', EX('jobs.csv'), '--resume', EX('resume-sample.md'), '--json']));
  assert.equal(ranked.length, 4);
  assert.match(ranked[ranked.length - 1].company, /Federal/);  // citizenship-only job ranks last
  const csvOut = path.join(home, 'ranked.csv');
  await cli(home, ['jobs', EX('jobs.csv'), '--out', csvOut]);
  assert.ok(existsSync(csvOut));
  assert.match(await cli(home, ['company', 'Dartmouth Health']), /Likely cap-exempt/);
  assert.match(await cli(home, ['opt']), /setup|not set/i);
});

test('cli: setup saves answers typed in', async () => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'healthhire-'));
  await cli(home, ['setup'], `${EX('resume-sample.md')}\ny\n2026-06-01\n2027-05-31\n10\n2026-11-20\nn\ny\nn\n`);
  const cfg = JSON.parse(readFileSync(path.join(home, 'config.json'), 'utf8'));
  assert.equal(cfg.needs_sponsorship, true);
  assert.equal(cfg.opt.opt_end, '2027-05-31');
  assert.equal(cfg.opt.stem_eligible, true);
  assert.match(await cli(home, ['opt']), /2027-05-31|days/);
});

let failed = 0;
for (const [name, fn] of TESTS) {
  try { await fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n')[0]}`); }
}
console.log(`healthhire standalone tests: ${TESTS.length - failed} passed, ${failed} failed`);
if (failed) process.exit(1);
