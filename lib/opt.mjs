// OPT clock. Reads YOUR dates from config/plugins.yml (capexempt-health block). Information only, never legal advice.
// Rules used: post-completion OPT allows 90 days of unemployment in total; STEM OPT adds 60 (150 total),
// needs an E-Verify employer, a Form I-983 training plan, and at least 20 hours/week. Confirm with your DSO.
const DAY = 86400000;
const d = s => (s ? new Date(`${s}T00:00:00`) : null);

export function optClock(settings = {}, today = new Date()) {
  const start = d(settings.opt_start), end = d(settings.opt_end);
  const used = Number(settings.unemployment_days_used ?? NaN);
  const asOf = d(settings.unemployment_days_as_of) || today;
  const employed = settings.currently_employed === true;
  const stem = settings.stem_eligible === true;
  const out = { configured: Boolean(start && end), warnings: [], facts: [] };
  if (!out.configured) {
    out.warnings.push('OPT dates not set. Add opt_start and opt_end (YYYY-MM-DD) under capexempt-health in config/plugins.yml.');
    return out;
  }
  const daysLeftOpt = Math.ceil((end - today) / DAY);
  out.facts.push(`OPT ends ${settings.opt_end} (${daysLeftOpt} days from today).`);
  const limit = 90 + (settings.on_stem_opt ? 60 : 0);
  if (Number.isFinite(used)) {
    const extra = employed ? 0 : Math.max(0, Math.floor((today - asOf) / DAY));
    const nowUsed = used + extra;
    const left = limit - nowUsed;
    out.facts.push(`Unemployment days used: about ${nowUsed} of ${limit}${extra ? ` (${used} as of ${settings.unemployment_days_as_of} + ${extra} since)` : ''}.`);
    if (left <= 0) out.warnings.push('You may have reached the unemployment limit. Contact your DSO now.');
    else if (left <= 15) out.warnings.push(`Only about ${left} unemployment days left. Contact your DSO and prioritize roles you can start quickly.`);
    else if (left <= 30) out.warnings.push(`About ${left} unemployment days left. Keep applications moving.`);
  } else {
    out.warnings.push('Unemployment days not set. Ask your DSO for your count and add unemployment_days_used + unemployment_days_as_of.');
  }
  if (stem) {
    out.facts.push('STEM OPT: you may qualify for 24 more months, only with an E-Verify employer and a Form I-983 plan.');
    if (daysLeftOpt <= 120 && daysLeftOpt > 0) out.warnings.push('Within 90–120 days of OPT end: STEM OPT applications can be filed up to 90 days before OPT ends. Talk to your DSO.');
  }
  if (daysLeftOpt <= 0) out.warnings.push('Your OPT end date has passed. Contact your DSO immediately.');
  out.advice = 'Information only. Your DSO and SEVP portal are the source of truth.';
  return out;
}
