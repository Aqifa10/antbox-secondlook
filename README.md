# SecondLook

**An invoice checker that shows a finance manager which lines need their eyes, and why.**

By **Aqifa**, for the AntBox Product Intern take-home assignment (KIIT 2028 batch).

The brief: 68% of beta customers stop using an AI tool by Week 3. One confident mistake ends their trust, and nobody can tell when to check its work. SecondLook is my answer for the person at a small Indian business who checks vendor invoices and answers for the payment.

- **A result for each check, not one score.** Match, Mismatch or Couldn't verify, with the source beside it.
- **Trust is earned per vendor and per check.** One mistake sends that check back to full review, not the whole tool.
- **People decide, and the log remembers.** Accepting a higher price never hides a tax problem.

**[Open the live prototype](https://antbox-secondlook-2uid59prz7fm7cce2yhwia.streamlit.app/)**

## Read the work

| Part | File |
|---|---|
| A. User research | [01_user_research.md](01_user_research.md) |
| B. Competitive teardown | [02_competitive_teardown.md](02_competitive_teardown.md) |
| C. PRD and strategy | [03_prd_and_strategy.md](03_prd_and_strategy.md) |
| D. Live prototype | [Open the app](https://antbox-secondlook-2uid59prz7fm7cce2yhwia.streamlit.app/) |
| D. Prototype notes | [prototype/README.md](prototype/README.md) |
| E. Metrics and ship-or-kill rule | [05_metrics_and_experiment.md](05_metrics_and_experiment.md) |

Screenshots and the sample invoice are in [assets](assets).

## Stretch work

| Stretch item | Where |
|---|---|
| Third competitor: Perplexity | [02_competitive_teardown.md](02_competitive_teardown.md), beside ChatGPT and Gemini |
| Two more failure cases: slow response and missing data | [03_prd_and_strategy.md, "Two more cases"](03_prd_and_strategy.md#two-more-cases) |
| Full staged rollout, with hypotheses and sample sizes | [05_metrics_and_experiment.md, section 3](05_metrics_and_experiment.md#3-full-staged-rollout) |

The usability test (04) was not attempted.

## Try the prototype

| To see | Open |
|---|---|
| First useful result in under 2 minutes | "Check this invoice" on the first screen |
| A high-confidence case with its evidence | Utkal Office Supplies |
| An unreadable scan | Mahanadi Furniture |
| Two order versions that conflict | ACME INV-2026-1204 |
| A correction and approval that update the log and trust record | ACME INV-2026-1187 |

To run it on your computer:

```
pip install -r requirements.txt
streamlit run streamlit_app.py
```

## What is real and what is sample data

- The ChatGPT, Gemini and Perplexity tests are real runs with real screenshots. The invoice and purchase order used in them are samples.
- The prototype uses sample data. No AI model runs, and nothing is sent or paid.
- Claude helped write the test prompts, draft the documents and write the prototype code.
