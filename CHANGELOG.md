# Changelog

## 0.3.2 (2026-11-26)
- Experience check now catches phrasings like "4 years of hands-on data analysis experience".

## 0.3.1 (2026-11-26)
- Fit score: level-I titles such as "Clinical Research Data Manager I" now count as entry level, not senior.

## 0.3.0 (2026-11-26)
- **Standalone:** new `healthhire` command; no other tools needed. Install with `npm install -g github:Vinaybolledu/healthhire`.
- `setup` saves your resume path and optional OPT details to `~/.healthhire/config.json`.
- `check` (file or pasted job post), `jobs` (rank a CSV, `--out ranked.csv`), `company`, `opt`, `config`.
- Reads Word `.docx` resumes as well as `.txt` / `.md`.
- New 0–100 fit score with reasons, including title seniority for new grads.
- Visa details only show when you say you need sponsorship (or pass `--visa`).
- career-ops plugin mode still works the same.

## 0.2.0 (2026-11-26)
- Renamed to **HealthHire** (was CapExempt Health; plugin id `healthhire`, was `capexempt-health`).
- Repositioned for all healthcare students and new grads; visa tools are now one feature among several.
- If you used 0.1.0: rename `plugins.local/capexempt-health` to `plugins.local/healthhire` and the `capexempt-health:` key in `config/plugins.yml` to `healthhire:`.

## 0.1.0 (2026-11-24)
First release.
- Cap-exempt leads: universities, university-affiliated hospitals and nonprofit research organizations, with evidence; never a negative label.
- Healthcare job-post signals: citizenship or clearance, clinical license, patient-care years, no-sponsorship, on-call and shifts, on-site/hybrid/remote, E-Verify, HIPAA, pay range.
- Credential gap check (Epic, RHIT, RHIA, CPC, CCS, CCRP, REDCap, SAS, SQL…) against your own cv.md.
- OPT clock from your own dates.
- 46 labelled tests; dependency-free; passes career-ops plugin-audit.
