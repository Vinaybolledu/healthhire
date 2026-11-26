# HealthHire

**The free, open-source AI job-search copilot for healthcare students and new grads.**

Health informatics · health information management · clinical research · revenue cycle and coding ·
public health · nursing and allied health · health IT.

Generic job tools treat a hospital posting like any other job. HealthHire reads it the way a healthcare
recruiter would: what license or certification it really needs, how much patient care it expects, the shifts,
the pay, and, for international students, whether the employer can sponsor a visa.

## What it does
| Feature | What you get |
|---|---|
| **Healthcare job-post check** | Flags the deal-breakers before you apply: clinical license required, years of patient care, citizenship or clearance, on-call and shift work, on-site / hybrid / remote, E-Verify, HIPAA, and the pay range as a yearly estimate. |
| **Credential gaps** | Compares what a posting asks for (Epic certification, RHIT, RHIA, CPC, CCS, CCRP, CPHIMS, REDCap, SAS, SQL, Tableau…) with your own resume, split into required and preferred, so you know what to learn next. It never adds anything to your resume. |
| **Employer insight** | Recognizes academic medical centers, university-affiliated hospitals and nonprofit research organizations, with the evidence for each. |
| **For international students (F-1 / OPT)** | H-1B cap-exempt *leads* (employers that can sponsor without the lottery), "no sponsorship" warnings, and an OPT clock: your end date, unemployment days left, and STEM OPT reminders, from dates you enter. |

Everything runs **on your own computer**. Nothing about you, your resume or your visa is uploaded anywhere.
No accounts, no API keys, no dependencies.

## Quick start
HealthHire runs inside [career-ops](https://github.com/career-ops-hq/career-ops), an open-source AI job-search agent.
Copy this folder to `plugins.local/healthhire/` in your career-ops install, enable it in `config/plugins.yml`, then:

```bash
node plugins.local/healthhire/check.mjs job --company "Boston Medical Center" --jd jds/<file>.md   # check one posting
node plugins.local/healthhire/check.mjs company "Dartmouth Health"                               # check one employer
node plugins.local/healthhire/check.mjs pipeline                                                 # rank your saved jobs
node plugins.local/healthhire/check.mjs opt                                                      # OPT clock
node --test plugins.local/healthhire/test/                                                       # 46 labelled tests
```
During evaluations, the agent follows `skill.md` and adds these results to its report.

## Settings
OPT dates are optional; add them in `config/plugins.yml` if you are on F-1 / OPT (see `skill.md` → Settings).

## Important
HealthHire gives you **leads, not legal answers**. Visa sponsorship and H-1B cap-exemption are decided per employer
and position. Ask HR, *"Is this position H-1B cap-exempt?"*, and confirm visa questions with your DSO or an
immigration attorney.

## How it compares
General job agents don't know healthcare credentials or shift work. Visa tools such as
[us-career-agent](https://github.com/job2-ai/us-career-agent), [h1b-finder](https://github.com/AYK175/h1b-finder)
and paid sponsor lists cover visas only, mostly for tech roles. **HealthHire is built for healthcare**: hospitals,
academic medical centers, health centers, clinical research and health IT.

## Roadmap
More health systems and research organizations, nursing and allied-health license rules by state,
residency and fellowship-style programs, and a resume keyword check for healthcare roles. Ideas welcome.

## Contributing
Issues and pull requests are welcome, especially hospitals and research organizations for `lib/employers.mjs`
and new credentials for `lib/credentials.mjs`.

## Author
Built by Vinay Prasad Bolledu, MS Health Informatics (New England College, 2026).

## License
MIT
