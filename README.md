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
| **Fit score** | Ranks jobs 0–100 for a student or new grad, with the reasons shown: deal-breakers, seniority of the title, years asked, and how many of the listed credentials you already have. |
| **Employer insight** | Recognizes academic medical centers, university-affiliated hospitals and nonprofit research organizations, with the evidence for each. |
| **For international students (F-1 / OPT)** | H-1B cap-exempt *leads* (employers that can sponsor without the lottery), "no sponsorship" warnings, and an OPT clock: your end date, unemployment days left, and STEM OPT reminders, from dates you enter. |

Everything runs **on your own computer**. Nothing about you, your resume or your visa is uploaded anywhere.
No accounts, no API keys, no dependencies. 55 automated tests.

## Install
You only need [Node.js](https://nodejs.org) 18 or newer (free). No accounts, no API keys, nothing else.

```bash
npm install -g github:Vinaybolledu/healthhire
healthhire setup
```
`setup` asks for your resume (Word `.docx`, `.txt` or `.md`) and, only if you're on F-1 / OPT, your OPT dates.
Your answers are saved on your computer in `~/.healthhire/config.json`.

## Use
```bash
healthhire check job.txt --company "Boston Medical Center"   # check one job post you saved as a text file
healthhire check                                              # or paste the job post straight in
healthhire jobs my-jobs.csv --out ranked.csv                  # rank a whole list of jobs by fit
healthhire company "Dartmouth Health"                         # what HealthHire knows about an employer
healthhire opt                                                # OPT clock (F-1 / OPT students)
```
Example output (`examples/job-post.txt` with the sample resume):
```text
Riverside Example Medical Center | Clinical Informatics Analyst I
  Fit: 73/100  Worth applying
    +5 entry-level title
    +8 you have 2 of the listed credential(s)/tool(s)
  Job post:
    [good] Uses E-Verify (needed for STEM OPT): "...We participate in E-Verify..."
    [info] Includes on-call duty: "...occasional on-call support during go-lives..."
    [info] Hybrid · HIPAA-regulated data
  Pay: 31.25–38.5 per hour (≈ $65,000–$80,080/yr)
  Missing (preferred/mentioned): Epic certification, CPHIMS, CAHIMS
  You have: SQL, Tableau
```
**Job lists:** any CSV with columns like `company`, `title`, `location`, `url` and (best) `description`.
Export one from a spreadsheet or a job tracker. Try it with the samples in [`examples/`](examples/).

Every score comes with its reasons (for example "-20 needs a clinical license", "+5 entry-level title"), so you can
see why a job ranks where it does.

## Use it with an AI agent (optional)
HealthHire also works as a plugin for [career-ops](https://github.com/career-ops-hq/career-ops), an open-source AI
job-search agent: copy this folder to `plugins.local/healthhire/` and enable it in `config/plugins.yml`.
The agent then follows [`skill.md`](skill.md) during its job evaluations. You don't need career-ops to use HealthHire.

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
