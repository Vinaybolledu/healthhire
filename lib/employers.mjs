// Employer knowledge for the cap-exempt classifier.
// H-1B cap-exempt employers (8 CFR 214.2(h)(8)(iii)(F), as updated by the H-1B modernization rule effective
// 2025-01-17): (1) institutions of higher education (public or nonprofit), (2) nonprofits related to or
// affiliated with one, and (3) nonprofit or governmental research organizations.
// This list only produces LEADS. Exemption is decided per employing entity; always confirm with HR.

// Academic medical centers / university-affiliated nonprofits, with the affiliated university.
// `mixed: true` = a health SYSTEM whose member hospitals differ; the specific employing entity matters.
export const AFFILIATED = [
  // New England
  { re: /mass(achusetts)? general brigham|\bmgb\b/i, aff: 'Harvard Medical School', mixed: true },
  { re: /massachusetts general hospital|\bmgh\b|mass general hospital/i, aff: 'Harvard Medical School' },
  { re: /brigham and women'?s|\bbwh\b/i, aff: 'Harvard Medical School' },
  { re: /dana[- ]?farber/i, aff: 'Harvard Medical School' },
  { re: /boston children'?s/i, aff: 'Harvard Medical School' },
  { re: /mclean hospital/i, aff: 'Harvard Medical School' },
  { re: /spaulding rehab/i, aff: 'Harvard Medical School' },
  { re: /joslin/i, aff: 'Harvard Medical School' },
  { re: /cambridge health alliance/i, aff: 'Harvard Medical School' },
  { re: /harvard medical faculty physicians/i, aff: 'Harvard Medical School (BIDMC)' },
  { re: /beth israel deaconess|\bbidmc\b/i, aff: 'Harvard Medical School' },
  { re: /beth israel lahey|\bbilh\b/i, aff: 'Harvard Medical School (BIDMC) and others', mixed: true },
  { re: /boston medical center/i, aff: 'Boston University Chobanian & Avedisian School of Medicine' },
  { re: /tufts medical center/i, aff: 'Tufts University School of Medicine' },
  { re: /tufts medicine/i, aff: 'Tufts University School of Medicine', mixed: true },
  { re: /umass memorial/i, aff: 'UMass Chan Medical School' },
  { re: /baystate/i, aff: 'UMass Chan Medical School - Baystate', mixed: true },
  { re: /dartmouth[- ]?(health|hitchcock)|dhmc/i, aff: 'Geisel School of Medicine at Dartmouth', mixed: true },
  { re: /brown (university )?health|lifespan|rhode island hospital|miriam hospital|bradley hospital/i, aff: 'Warren Alpert Medical School of Brown University', mixed: true },
  { re: /yale new haven/i, aff: 'Yale School of Medicine', mixed: true },
  { re: /maine ?health|maine medical center/i, aff: 'Tufts University School of Medicine (MMC program)', mixed: true },
  { re: /university of vermont (medical center|health)/i, aff: 'UVM Larner College of Medicine', mixed: true },
  { re: /uconn health/i, aff: 'University of Connecticut' },
  // National (common targets)
  { re: /johns hopkins/i, aff: 'Johns Hopkins University' },
  { re: /penn medicine|hospital of the university of pennsylvania/i, aff: 'University of Pennsylvania' },
  { re: /children'?s hospital of philadelphia|\bchop\b/i, aff: 'University of Pennsylvania' },
  { re: /nyu langone/i, aff: 'NYU Grossman School of Medicine' },
  { re: /mount sinai/i, aff: 'Icahn School of Medicine at Mount Sinai', mixed: true },
  { re: /newyork-?presbyterian/i, aff: 'Columbia and Weill Cornell', mixed: true },
  { re: /cleveland clinic/i, aff: 'Case Western Reserve University (Lerner College)', mixed: true },
  { re: /mayo clinic/i, aff: 'Mayo Clinic Alix School of Medicine' },
  { re: /duke (university )?health/i, aff: 'Duke University' },
  { re: /michigan medicine/i, aff: 'University of Michigan' },
  { re: /cincinnati children'?s/i, aff: 'University of Cincinnati' },
  { re: /\bucsf\b/i, aff: 'University of California, San Francisco' },
  { re: /stanford (health|medicine)/i, aff: 'Stanford University' },
  { re: /vanderbilt university medical/i, aff: 'Vanderbilt University' },
  { re: /university hospitals\b/i, aff: 'Case Western Reserve University', mixed: true },
];

// Nonprofit / governmental research organizations (category 3).
export const RESEARCH = [
  /broad institute/i, /whitehead institute/i, /jackson laboratory/i, /wistar/i, /fred hutch/i,
  /scripps research/i, /salk institute/i, /howard hughes/i, /\brti international\b/i, /\bnorc\b/i,
  /national institutes? of health|\bnih\b/i, /dana[- ]?farber/i, /ragon institute/i, /wyss institute/i,
  /draper\b/i, /mitre\b/i, /jaeb center/i, /hebrew seniorlife/i,
];

// For-profit schools are NOT "institutions of higher education" for this purpose.
export const FOR_PROFIT_SCHOOLS = /devry|university of phoenix|capella|walden university|strayer|grand canyon|galen college|american intercontinental|colorado technical|purdue global|joyce university|national american university|keiser university/i;

// A college or university by name (public or nonprofit ones qualify).
export const UNIVERSITY = /\b(universit(y|ies)|college|institute of technology|school of (medicine|public health|nursing)|medical school|community college)\b/i;
