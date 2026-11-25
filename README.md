# CapExempt Health

**`career-ops-plugin-capexempt-health`**: the open-source job-search plugin built for **international healthcare students**.

A [career-ops](https://github.com/career-ops-hq/career-ops) plugin for **international students (F-1 / OPT) looking
for US healthcare jobs**: health informatics, health information management, clinical research, revenue cycle,
public health, nursing and allied health.

## What it does
| Feature | What you get |
|---|---|
| **Cap-exempt leads** | Flags universities, university-affiliated hospitals (Harvard, BU, Tufts, Dartmouth, Brown, Yale…), and nonprofit research organizations, plus postings that mention "teaching hospital" or a university affiliation. Each lead shows its evidence. It never claims an employer is *not* cap-exempt. |
| **Healthcare job-post warnings** | Citizenship or clearance required, clinical license required, years of patient care, "no sponsorship", on-call/shifts, on-site/hybrid/remote, E-Verify, HIPAA, pay range as a yearly estimate. |
| **Credential gaps** | Compares what a posting asks for (Epic certification, RHIT, CPC, CCRP, REDCap, SAS, SQL…) with your `cv.md`, split into required and preferred. It never adds anything to your CV. |
| **OPT clock** | OPT end date, unemployment days left, STEM OPT reminders, from dates you enter. |

All checks run **on your computer**. Nothing about you or your visa is sent anywhere.

## Use
```bash
node plugins.local/capexempt-health/check.mjs pipeline                 # rank pending jobs by cap-exempt lead
node plugins.local/capexempt-health/check.mjs job --company "Boston Medical Center" --jd jds/<file>.md
node plugins.local/capexempt-health/check.mjs company "Dartmouth Health"
node plugins.local/capexempt-health/check.mjs opt
node --test plugins.local/capexempt-health/test/                       # 46 labelled tests
```
During evaluations, the career-ops agent follows `skill.md` and adds these results to its work-authorization section.
Works well alongside the bundled `h1b-sponsor` plugin (Department of Labor filing history).

## Settings
Put your OPT dates in `config/plugins.yml` (see `skill.md` → Settings).

## Important
This plugin finds **leads, not legal answers**. H-1B cap-exemption is decided per employer and position. Always ask
HR, *"Is this position H-1B cap-exempt?"*, and confirm visa questions with your DSO or an immigration attorney.

## License
MIT

## How it compares
Other tools help with visas in general: [us-career-agent](https://github.com/job2-ai/us-career-agent) (US visa filter for career-ops),
[h1b-finder](https://github.com/AYK175/h1b-finder) (cap-exempt ranking for AI/ML/data science roles),
and paid cap-exempt job lists. **CapExempt Health focuses on healthcare**: hospitals, academic medical centers,
health centers, clinical research and health IT, with healthcare credentials (Epic, RHIT, CPC, CCRP, REDCap…) and the OPT clock.

## Author
Built by Vinay Prasad Bolledu, MS Health Informatics (New England College, 2026).
Issues and pull requests welcome, especially more academic medical centers and research organizations for `lib/employers.mjs`.
