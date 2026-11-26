// One place that turns (employer, posting, resume) into a full HealthHire result with a 0-100 fit score.
import { classifyCapExempt } from './capexempt.mjs';
import { scanSignals } from './signals.mjs';
import { credentialGaps } from './credentials.mjs';

const CAP_BONUS = { stated: 15, likely: 15, possible: 8, maybe: 3 };

export function analyzeJob({ company = '', title = '', text = '', resumeText = '', needsSponsorship = false } = {}) {
  const sig = scanSignals(text);
  const credentials = credentialGaps(text, resumeText);
  const capExempt = classifyCapExempt({ company, text });
  const has = id => sig.signals.some(s => s.id === id);
  const reasons = [];
  let score = 60;
  const add = (n, why) => { score += n; reasons.push(`${n > 0 ? '+' : ''}${n} ${why}`); };

  if (has('citizenship')) add(-50, 'requires US citizenship or clearance');
  // New grads: senior titles are a stretch. Judged from the job title only.
  // A level number wins over the job function: "Data Manager I" is entry level.
  const levelOne = /\b(I|1)\b(?=\s*(?:$|[,(\-–|]))/.test(title);
  if (!levelOne && /\b(senior|sr\.?|lead|principal|manager|director|supervisor|chief|head of)\b|\b(III|IV)\b/i.test(title)) add(-20, 'senior-level title');
  else if (/\b(II|2)\b(?!\s*-)/.test(title)) add(-10, 'mid-level title (II)');
  else if (levelOne || /\b(entry|junior|jr\.?|associate|assistant|trainee|intern|new grad\w*|fellow)\b/i.test(title)) add(5, 'entry-level title');
  const licensed = credentials.matched.some(m => /RN|LPN|license/i.test(m));
  if (has('license') && !licensed) add(-20, 'needs a clinical license');
  if (has('patient-care')) add(-15, 'asks for years of patient care');
  if (needsSponsorship && has('no-sponsorship')) add(-25, 'says it will not sponsor visas');
  if (sig.minYearsAsked >= 5) add(-20, `asks for ${sig.minYearsAsked}+ years`);
  else if (sig.minYearsAsked >= 3) add(-10, `asks for ${sig.minYearsAsked}+ years`);
  if (resumeText) {
    const miss = Math.min(credentials.missingRequired.length, 4);
    if (miss) add(-8 * miss, `missing ${miss} required credential(s)/tool(s)`);
    const got = Math.min(credentials.matched.length, 5);
    if (got) add(4 * got, `you have ${got} of the listed credential(s)/tool(s)`);
  }
  if (needsSponsorship && CAP_BONUS[capExempt.verdict]) add(CAP_BONUS[capExempt.verdict], `cap-exempt lead (${capExempt.verdict})`);
  if (needsSponsorship && has('e-verify')) add(3, 'uses E-Verify (STEM OPT)');

  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 75 ? 'Strong fit' : score >= 55 ? 'Worth applying' : score >= 35 ? 'Stretch' : 'Likely skip';
  return { company, title, fit: { score, verdict, reasons }, ...sig, credentials, capExempt };
}

// Human-readable report for one job. `visa` controls whether cap-exempt details are shown.
export function formatJob(r, { visa = false, title = '' } = {}) {
  const L = [];
  L.push(`\n${r.company || '(employer not given)'}${title ? ' | ' + title : ''}`);
  L.push(`  Fit: ${r.fit.score}/100  ${r.fit.verdict}`);
  for (const why of r.fit.reasons) L.push(`    ${why}`);
  const order = { blocker: 0, warning: 1, good: 2, info: 3 };
  const sigs = [...r.signals].sort((a, b) => order[a.level] - order[b.level]);
  if (sigs.length) L.push('  Job post:');
  for (const s of sigs) L.push(`    [${s.level}] ${s.label}: "${s.evidence}"`);
  if (r.minYearsAsked != null) L.push(`  Experience asked: up to ${r.minYearsAsked}+ years`);
  if (r.pay) L.push(`  Pay: ${r.pay.low}–${r.pay.high} per ${r.pay.unit} (≈ $${r.pay.yearlyEstimate[0].toLocaleString()}–$${r.pay.yearlyEstimate[1].toLocaleString()}/yr)`);
  const c = r.credentials;
  if (c.missingRequired.length) L.push(`  Missing (required): ${c.missingRequired.join(', ')}`);
  if (c.missingPreferred.length) L.push(`  Missing (preferred/mentioned): ${c.missingPreferred.join(', ')}`);
  if (c.matched.length) L.push(`  You have: ${c.matched.join(', ')}`);
  if (visa) {
    L.push(`  Visa: ${r.capExempt.label}`);
    for (const e of [...r.capExempt.evidence, ...r.capExempt.notes]) L.push(`    - ${e}`);
    L.push(`    ${r.capExempt.advice}`);
  }
  return L.join('\n');
}
