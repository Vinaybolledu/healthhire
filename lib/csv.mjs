// Small CSV reader/writer (quotes, commas and newlines inside quotes). Dependency-free.
export function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(c => c !== '')) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim());
  return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

// Find a column by any of several common names (case-insensitive).
export function pick(row, names) {
  const keys = Object.keys(row);
  for (const n of names) {
    const k = keys.find(k => k.toLowerCase().replace(/[^a-z]/g, '') === n);
    if (k && row[k]) return row[k];
  }
  return '';
}

export const COLUMNS = {
  company: ['company', 'employer', 'organization', 'companyname'],
  title: ['title', 'jobtitle', 'position', 'role'],
  location: ['location', 'city', 'joblocation'],
  url: ['applyurl', 'url', 'joburl', 'link', 'joblink', 'applylink'],
  description: ['description', 'jobdescription', 'jd', 'details', 'summary'],
};

export function toCsv(rows) {
  if (!rows.length) return '';
  const head = Object.keys(rows[0]);
  const esc = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [head.map(esc).join(','), ...rows.map(r => head.map(h => esc(r[h])).join(','))].join('\n') + '\n';
}
