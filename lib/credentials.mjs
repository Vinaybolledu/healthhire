// Healthcare credential and tool gap check: what the posting asks for vs. what YOUR cv.md / profile shows.
// It never adds anything to your CV. It only reports gaps.
const C = (name, re, kind = 'credential') => ({ name, re, kind });

export const CATALOG = [
  // Health information / coding
  C('RHIA', /\bRHIA\b/), C('RHIT', /\bRHIT\b/), C('CCS', /\bCCS\b/), C('CCA', /\bCCA\b/), C('CPC', /\bCPC\b/),
  C('CDIP / CCDS (clinical documentation)', /\b(CDIP|CCDS)\b/), C('CHDA', /\bCHDA\b/),
  // Informatics
  C('Epic certification', /epic[^.]{0,40}(certif\w*|credential\w*|accredit\w*)|(certif\w*|credential\w*)[^.]{0,25}\bepic\b/i),
  C('Epic Cogito / Clarity / Caboodle', /\b(cogito|clarity|caboodle)\b/i, 'tool'),
  C('CPHIMS', /\bCPHIMS\b/), C('CAHIMS', /\bCAHIMS\b/), C('CPHQ', /\bCPHQ\b/),
  // Clinical research
  C('CCRP (SOCRA)', /\bCCRP\b/), C('ACRP-CP / CCRC', /\b(ACRP-CP|CCRC|CCRA)\b/),
  C('GCP training', /\b(GCP|good clinical practice)\b/i), C('CITI training', /\bCITI\b/),
  // Clinical licenses
  C('RN license', /\b(RN|registered nurse)\b/), C('LPN license', /\bLPN\b/), C('NCLEX', /\bNCLEX\b/),
  C('Pharmacy technician (CPhT)', /\bCPhT\b/), C('CMA (medical assistant)', /\bCMA\b/), C('BLS', /\bBLS\b|basic life support/i),
  // Quality / project
  C('Lean / Six Sigma', /lean six sigma|six sigma|\blean\b certif/i), C('PMP', /\bPMP\b/),
  // Tools
  C('SQL', /\bSQL\b/, 'tool'), C('Tableau', /\btableau\b/i, 'tool'), C('Power BI', /power ?bi/i, 'tool'),
  C('Python', /\bpython\b/i, 'tool'), C('R', /\bR\b(?! ?&)(?=[ ,/)])|\bRStudio\b/, 'tool'), C('SAS', /\bSAS\b/, 'tool'),
  C('SPSS', /\bSPSS\b/, 'tool'), C('Stata', /\bstata\b/i, 'tool'), C('REDCap', /\bredcap\b/i, 'tool'),
  C('Excel', /\bexcel\b/i, 'tool'), C('HL7 / FHIR', /\b(HL7|FHIR)\b/, 'tool'), C('ICD-10', /\bICD-?10\b/i, 'tool'),
];

function requiredness(text, index) {
  const a = text.lastIndexOf('\n', index), b = text.indexOf('\n', index);
  const line = text.slice(a < 0 ? 0 : a, b < 0 ? text.length : b).toLowerCase();
  if (/prefer|plus|nice to have|desired|a bonus/.test(line)) return 'preferred';
  if (/require|must|minimum|mandatory/.test(line)) return 'required';
  // Fall back to the nearest section heading above.
  const before = text.slice(Math.max(0, index - 1500), index).toLowerCase();
  const req = before.lastIndexOf('required'), pref = before.lastIndexOf('prefer');
  if (req === -1 && pref === -1) return 'mentioned';
  return pref > req ? 'preferred' : 'required';
}

export function credentialGaps(jdText = '', candidateText = '') {
  const asked = [];
  for (const c of CATALOG) {
    const m = c.re.exec(jdText);
    if (!m) continue;
    const have = c.re.test(candidateText);
    asked.push({ name: c.name, kind: c.kind, level: requiredness(jdText, m.index), have });
  }
  const order = { required: 0, preferred: 1, mentioned: 2 };
  asked.sort((x, y) => (x.have - y.have) || (order[x.level] - order[y.level]));
  return {
    missingRequired: asked.filter(a => !a.have && a.level === 'required').map(a => a.name),
    missingPreferred: asked.filter(a => !a.have && a.level !== 'required').map(a => a.name),
    matched: asked.filter(a => a.have).map(a => a.name),
    all: asked,
  };
}
