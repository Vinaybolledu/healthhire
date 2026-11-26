// Labelled tests for healthhire. Run: node --test plugins.local/healthhire/test/
import { strict as assert } from 'node:assert';

// Tiny runner (registry plugins may not import node:test).
const TESTS = [];
const test = (name, fn) => TESTS.push([name, fn]);
import { classifyCapExempt } from '../lib/capexempt.mjs';
import { scanSignals } from '../lib/signals.mjs';
import { credentialGaps } from '../lib/credentials.mjs';
import { optClock } from '../lib/opt.mjs';

// [company, posting text, expected verdict]
const CASES = [
  // Universities and named academic medical centers -> likely
  ['Boston University', '', 'likely'],
  ['University of New Hampshire', '', 'likely'],
  ['University System of New Hampshire', '', 'likely'],
  ['Brown University', '', 'likely'],
  ['Johns Hopkins University', '', 'likely'],
  ['Massachusetts General Hospital', '', 'likely'],
  ["Brigham and Women's Hospital, Inc.", '', 'likely'],
  ['Mass General Brigham', '', 'likely'],
  ['Dana-Farber Cancer Institute', '', 'likely'],
  ["Boston Children's Hospital", '', 'likely'],
  ['Beth Israel Lahey Health', '', 'likely'],
  ['Boston Medical Center Health System', '', 'likely'],
  ['Tufts Medicine', '', 'likely'],
  ['UMass Memorial Health', '', 'likely'],
  ['Dartmouth Health', '', 'likely'],
  ['Dartmouth-Hitchcock Medical Center', '', 'likely'],
  ['Brown University Health', '', 'likely'],
  ['Yale New Haven Health', '', 'likely'],
  ['Spaulding Rehabilitation Hospital', '', 'likely'],
  ["Cincinnati Children's Hospital", '', 'likely'],
  ['Broad Institute', '', 'likely'],
  ['Jackson Laboratory', '', 'likely'],
  // Posting text signals
  ['Elliot Health System', 'Elliot Hospital is a teaching hospital affiliated with the Geisel School of Medicine at Dartmouth.', 'possible'],
  ['Exeter Health Resources', 'We serve as an academic medical center partner for regional nursing programs.', 'possible'],
  ['Some Memorial Hospital', 'As a teaching affiliate of the University of Vermont, we train residents.', 'possible'],
  ['Valley Regional Hospital', 'Valley Regional is a nonprofit critical access hospital serving rural NH.', 'maybe'],
  ['Lamprey Health Care', 'Lamprey Health Care is a Federally Qualified Health Center (FQHC).', 'maybe'],
  ['Catholic Medical Center', 'We host a family medicine residency program.', 'maybe'],
  ['Any Hospital', 'This position is H-1B cap-exempt.', 'stated'],
  ['Any Clinic', 'This role is cap-subject.', 'stated-not-exempt'],
  // For-profit / ordinary employers -> never a positive label from the name
  ['DeVry University', '', 'unknown'],
  ['Parallon', 'in partnership with Galen College of Nursing', 'unknown'],
  ['Optum', '', 'unknown'],
  ['PointClickCare', '', 'unknown'],
  ['Elevance Health', '', 'unknown'],
  ['CVS Health', '', 'unknown'],
  ['Concord Hospital', '', 'unknown'],
  ['State Street', '', 'unknown'],
];

for (const [company, text, want] of CASES) {
  test(`cap-exempt: ${company} -> ${want}`, () => {
    assert.equal(classifyCapExempt({ company, text }).verdict, want);
  });
}

test('cap-exempt never returns a plain "no"', () => {
  for (const [company, text] of CASES) {
    const r = classifyCapExempt({ company, text });
    assert.ok(!/^no$|not cap-exempt$/i.test(r.verdict));
    assert.match(r.advice, /not legal advice/i);
  }
});

test('mixed health systems carry an "ask HR" note', () => {
  const r = classifyCapExempt({ company: 'Mass General Brigham' });
  assert.ok(r.notes.some(n => /member hospital|entity/i.test(n)));
});

test('signals: blockers and warnings', () => {
  const s = scanSignals('Must be a U.S. citizen. Active RN license required. 3+ years of direct patient care. We do not sponsor visas. Hybrid. We participate in E-Verify. HIPAA.').signals.map(x => x.id);
  for (const id of ['citizenship', 'license', 'patient-care', 'no-sponsorship', 'hybrid', 'e-verify', 'hipaa']) assert.ok(s.includes(id), id);
});

test('signals: "prior authorization" is not a visa signal', () => {
  const s = scanSignals('Experience with prior authorization workflows preferred.').signals.map(x => x.id);
  assert.ok(!s.includes('no-sponsorship'));
});

test('signals: pay range, hourly and yearly', () => {
  assert.deepEqual(scanSignals('Pay: $25.50 - $30.00 per hour').pay.yearlyEstimate, [53040, 62400]);
  assert.deepEqual(scanSignals('Salary range $62,500 - $91,000 a year').pay.yearlyEstimate, [62500, 91000]);
  assert.deepEqual(scanSignals('$70k-$85k').pay.yearlyEstimate, [70000, 85000]);
});

test('signals: years of experience', () => {
  assert.equal(scanSignals('Requires 3-5 years of relevant experience.').minYearsAsked, 3);
  assert.equal(scanSignals('A minimum of 4 years of hands-on data analysis experience.').minYearsAsked, 4);
  assert.equal(scanSignals('2 years of Epic build experience preferred').minYearsAsked, 2);
  assert.equal(scanSignals('Founded 25 years ago. Experience a great culture.').minYearsAsked, null);
});

test('credentials: required vs preferred vs have', () => {
  const jd = 'Required:\n- SAS or SPSS required\n- REDCap experience\nPreferred:\n- Epic certification preferred\n- SQL a plus';
  const cv = 'Skills: SQL, Tableau, Python. Certifications: GCP, HIPAA.';
  const g = credentialGaps(jd, cv);
  assert.ok(g.missingRequired.includes('SAS'));
  assert.ok(g.missingPreferred.includes('Epic certification'));
  assert.ok(g.matched.includes('SQL'));
  assert.ok(!g.matched.includes('Epic certification'));
});

test('opt clock: warns without dates, counts days with dates', () => {
  assert.equal(optClock({}).configured, false);
  const r = optClock({ opt_start: '2026-06-01', opt_end: '2027-05-31', unemployment_days_used: 70,
    unemployment_days_as_of: '2026-11-14', stem_eligible: true }, new Date('2026-11-24T00:00:00'));
  assert.ok(r.facts.some(f => /about 80 of 90/.test(f)));
  assert.ok(r.warnings.some(w => /10 unemployment days left/.test(w)));
});

let failed = 0;
for (const [name, fn] of TESTS) {
  try { fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n')[0]}`); }
}
console.log(`healthhire tests: ${TESTS.length - failed} passed, ${failed} failed`);
if (failed) process.exit(1);
