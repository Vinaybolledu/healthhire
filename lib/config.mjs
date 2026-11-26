// Standalone settings, kept on your own computer: ~/.healthhire/config.json (or $HEALTHHIRE_HOME/config.json).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Read the location each time, so HEALTHHIRE_HOME can change between runs.
export const homeDir = () => process.env.HEALTHHIRE_HOME || path.join(os.homedir(), '.healthhire');
export const configFile = () => path.join(homeDir(), 'config.json');

export const DEFAULTS = {
  resume: '',                 // path to your resume (.docx, .txt or .md)
  needs_sponsorship: false,   // true if you are on F-1 / OPT or will need a work visa
  opt: {                      // optional, only for F-1 / OPT students; your own facts, never guessed
    opt_start: '', opt_end: '', unemployment_days_used: '', unemployment_days_as_of: '',
    currently_employed: '', stem_eligible: '', on_stem_opt: '',
  },
};

export function loadConfig() {
  if (!existsSync(configFile())) return structuredClone(DEFAULTS);
  const c = JSON.parse(readFileSync(configFile(), 'utf8'));
  return { ...DEFAULTS, ...c, opt: { ...DEFAULTS.opt, ...(c.opt || {}) } };
}

export function saveConfig(c) {
  mkdirSync(homeDir(), { recursive: true });
  writeFileSync(configFile(), JSON.stringify(c, null, 2) + '\n', { mode: 0o600 });
}

// optClock() expects typed values; drop blanks and convert "true"/"false"/numbers.
export function optSettings(c) {
  const out = {};
  for (const [k, v] of Object.entries(c.opt || {})) {
    if (v === '' || v == null) continue;
    out[k] = v === 'true' ? true : v === 'false' ? false : /^-?\d+$/.test(String(v)) ? Number(v) : v;
  }
  return out;
}
