// Cap-exempt classifier. Produces a LEAD with evidence, never a negative answer.
// Verdicts, strongest first: stated > likely > possible > maybe > unknown.
import { AFFILIATED, RESEARCH, FOR_PROFIT_SCHOOLS, UNIVERSITY } from './employers.mjs';

const STATED = /\bcap[- ]exempt\b/i;
const NOT_EXEMPT_STATED = /\b(not|isn'?t|is not) (h-?1b )?cap[- ]exempt\b|\bcap[- ]subject\b/i;
const STRONG = new RegExp([
  String.raw`academic medical cent(er|re)`,
  String.raw`teaching hospital`,
  String.raw`(affiliat\w*|teaching (hospital|affiliate)|academic partner\w*) (with|of|for) (the )?[\w .&'’-]{0,60}?(universit\w*|college|school of medicine|medical school)`,
  String.raw`(universit\w*|college|school of medicine)[\w .&'’-]{0,60}? (affiliat\w*|teaching hospital|academic partner)`,
  String.raw`nonprofit research (institute|organi[sz]ation)`,
  String.raw`research institute`,
].join('|'), 'i');
const HINT = /residency program|graduate medical education|\bGME\b|clinical (training|rotation) site|medical students|nursing students|critical access hospital|federally qualified health cent\w*|\bFQHC\b|non-?profit|not-for-profit|501\(c\)\(3\)/i;

function quote(text, re) {
  const m = re.exec(text);
  if (!m) return null;
  const start = Math.max(0, m.index - 60);
  const end = Math.min(text.length, m.index + m[0].length + 60);
  return (start > 0 ? '…' : '') + text.slice(start, end).replace(/\s+/g, ' ').trim() + (end < text.length ? '…' : '');
}

export function classifyCapExempt({ company = '', text = '' } = {}) {
  const evidence = [];
  const notes = [];
  const forProfit = FOR_PROFIT_SCHOOLS.test(company) || FOR_PROFIT_SCHOOLS.test(text.slice(0, 6000));
  if (forProfit) notes.push('A for-profit school is named; for-profit schools do not create cap-exemption.');

  if (NOT_EXEMPT_STATED.test(text)) {
    // The posting itself says so. Report it as stated by the employer, not as our judgment.
    return result('stated-not-exempt', [`Posting says: "${quote(text, NOT_EXEMPT_STATED)}"`], notes);
  }
  if (STATED.test(text)) return result('stated', [`Posting says: "${quote(text, STATED)}"`], notes);

  const aff = AFFILIATED.find(a => a.re.test(company));
  if (aff) {
    evidence.push(`${company} is affiliated with ${aff.aff}.`);
    if (aff.mixed) notes.push('This is a health system: exemption depends on which member hospital or entity employs you. Ask HR about this specific position.');
    return result('likely', evidence, notes);
  }
  if (RESEARCH.some(r => r.test(company))) {
    evidence.push(`${company} looks like a nonprofit or government research organization.`);
    return result('likely', evidence, notes);
  }
  if (UNIVERSITY.test(company) && !FOR_PROFIT_SCHOOLS.test(company)) {
    evidence.push(`${company} is a college or university (qualifies if public or nonprofit).`);
    return result('likely', evidence, notes);
  }
  if (!forProfit && STRONG.test(text)) {
    evidence.push(`Posting says: "${quote(text, STRONG)}"`);
    return result('possible', evidence, notes);
  }
  if (HINT.test(text)) {
    evidence.push(`Posting says: "${quote(text, HINT)}"`);
    notes.push('A nonprofit or training signal alone is not enough; the employer needs a university affiliation or a research mission.');
    return result('maybe', evidence, notes);
  }
  return result('unknown', evidence, notes);
}

const LABEL = {
  stated: 'Posting states the role is cap-exempt',
  'stated-not-exempt': 'Posting states the role is cap-subject (H-1B lottery applies)',
  likely: 'Likely cap-exempt',
  possible: 'Possibly cap-exempt',
  maybe: 'Maybe cap-exempt',
  unknown: 'No cap-exempt signal found (this does not mean it is cap-subject)',
};

function result(verdict, evidence, notes) {
  return {
    verdict,
    label: LABEL[verdict],
    evidence,
    notes,
    advice: 'A lead, not legal advice. Ask HR: "Is this position H-1B cap-exempt?" and confirm with your DSO.',
  };
}
