// Healthcare job-description signals: blockers, warnings and useful facts, each with the matching text.
const S = (id, level, re, label) => ({ id, level, re, label });

const RULES = [
  S('citizenship', 'blocker', /u\.?s\.? citizen(ship)? (is )?required|must be a u\.?s\.? citizen|security clearance|clearance required|green card holders? only/i, 'Requires US citizenship or a security clearance'),
  S('no-sponsorship', 'warning', /(not|unable to|cannot|can't|will not|won't|do not|does not) (currently )?(provide|offer|support)?\s?(visa |immigration |h-?1b )?sponsor/i, 'Says it will not sponsor visas (OPT may still work now; plan for later)'),
  S('license', 'warning', /(active|current|valid|unrestricted) [\w ]{0,30}(licens\w*|rn|lpn|registered nurse)|must be licensed|licensure (is )?required|(rn|lpn|pharmacist) licens\w*/i, 'Needs a clinical license'),
  S('patient-care', 'warning', /\d+\+?\s*(-\s*\d+\s*)?years?[^.]{0,40}(direct )?(patient care|clinical experience|bedside)/i, 'Asks for years of direct patient care or clinical experience'),
  S('on-call', 'info', /on[- ]call/i, 'Includes on-call duty'),
  S('shifts', 'info', /night shift|evening shift|weekend(s)? (required|rotation)|rotating shift|12[- ]hour shift/i, 'Shift, night or weekend work'),
  S('onsite', 'info', /fully on[- ]?site|100% on[- ]?site|on[- ]?site only|in[- ]office only/i, 'On-site only'),
  S('remote', 'info', /fully remote|100% remote|remote[- ]first|work from home/i, 'Remote'),
  S('hybrid', 'info', /\bhybrid\b/i, 'Hybrid'),
  S('e-verify', 'good', /\be-?verify\b/i, 'Uses E-Verify (needed for STEM OPT)'),
  S('hipaa', 'info', /\bhipaa\b/i, 'HIPAA-regulated data'),
];

export function scanSignals(text = '') {
  const out = [];
  for (const r of RULES) {
    const m = r.re.exec(text);
    if (m) out.push({ id: r.id, level: r.level, label: r.label, evidence: snippet(text, m) });
  }
  const yrs = [...text.matchAll(/(\d{1,2})\+?\s*(?:-|to)?\s*(\d{1,2})?\s*years?\s+(?:of\s+)?(?:relevant\s+|related\s+|professional\s+|progressive\s+)?(?:work\s+)?experience/gi)]
    .map(m => Number(m[1])).filter(n => n <= 20);
  const pay = payRange(text);
  return { signals: out, minYearsAsked: yrs.length ? Math.max(...yrs) : null, pay };
}

function payRange(text) {
  const m = /\$\s?([\d,]+(?:\.\d+)?)\s*(k)?\s*(?:-|–|to)\s*\$?\s?([\d,]+(?:\.\d+)?)\s*(k)?\s*(?:\/|per|an?)?\s*(hour|hr|year|yr|annually|annual)?/i.exec(text);
  if (!m) return null;
  const n = (v, k) => Number(v.replace(/,/g, '')) * (k ? 1000 : 1);
  const lo = n(m[1], m[2]); const hi = n(m[3], m[4]);
  const unit = /h/i.test(m[5] || '') || hi < 300 ? 'hour' : 'year';
  const r = v => (unit === 'hour' ? Math.round(v * 100) / 100 : Math.round(v));
  const yearly = unit === 'hour' ? [Math.round(lo * 2080), Math.round(hi * 2080)] : [Math.round(lo), Math.round(hi)];
  return { low: r(lo), high: r(hi), unit, yearlyEstimate: yearly };
}

function snippet(text, m) {
  const a = Math.max(0, m.index - 50), b = Math.min(text.length, m.index + m[0].length + 50);
  return text.slice(a, b).replace(/\s+/g, ' ').trim();
}
