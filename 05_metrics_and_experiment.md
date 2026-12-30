# Metrics and ship-or-kill rule

**Author:** Aqifa
**Product:** SecondLook, from the [PRD](03_prd_and_strategy.md)

**The question is not "do people use it?" but "can they stop rechecking without missing mistakes?"** So the main number counts decisions that turned out right, and the launch rule looks only at mistakes nobody was warned about.

Targets are starting judgements, not results. Where no baseline exists, the table says how we get one. Claude helped draft this file.

## 1. Metrics

| Metric | What we count | Baseline | Target | Window |
|---|---|---|---|---|
| **North Star: trusted decisions** | Invoices approved, held or rejected in SecondLook, with every open check answered and no missed mistake found in the next 14 days | Each customer's own Week 1 count | Week 3 count is at least 80% of Week 1 | Days 1 to 7 against days 15 to 21 |
| **Activation** | New customers who upload their own invoice, see the first result in under 2 minutes, and confirm or correct at least one check | Not measured. The first 10 customers set it | 60% | First session |
| **Retention** | Customers who decide at least one invoice in Week 3 | 32% (68% have stopped, per the brief) | 50% | Days 15 to 21 |
| **Guardrail 1: silent error rate** | Results marked **Match** that were wrong, out of all Match results a person rechecked | Not measured. Shadow Mode sets it | 1% or less | Every 28 days |
| **Guardrail 2: "The check is wrong" rate** | Checks the reviewer corrected, out of all checks they confirmed or corrected | Not measured. First 14 days of Assisted Review | 5% or less | Every 14 days |

**Why these**

- **The North Star is compared with Week 1** because the problem is a drop after Week 1. A customer who leaves counts as zero, so losing people can't make the number look better.
- **Activation needs the customer's own invoice.** Our sample invoice proves the screen works, not that the product helps.
- **"We accept the difference" is not counted in Guardrail 2.** The AI was right, and the person made a business choice. Mixing the two would punish the AI for good warnings.
- **A very low Guardrail 2 is not always good news.** People may be confirming without reading. We compare it with Guardrail 1 before celebrating.

**If a guardrail is crossed:** that check goes back to "Check every time" for all customers until the cause is fixed. The other checks carry on.

## 2. Ship-or-kill rule: Shadow Mode to Assisted Review

| Stage | What happens |
|---|---|
| **Shadow Mode** | SecondLook checks real invoices, but reviewers don't see its results. They work as usual |
| **Assisted Review** | Reviewers see the check sheet and make every decision. Nothing is approved automatically |

> **Metric:** silent error rate, the share of Match results that were wrong.
> **Threshold:** at most 2 wrong in at least 630 Match results.
> **Window:** 28 days.
>
> **Ship** if all of that is met.
> **Kill** if there are 3 or more wrong, or fewer than 630 results after 28 days. Assisted Review does not launch.

After a kill, we get one fix and one fresh 28-day run with new invoices. If that fails too, we stop building Assisted Review.

**Why the silent error rate?** A false warning costs a few minutes. A wrong Match can send money out, because it tells the reviewer not to look. Override rate can't decide this step: in Shadow Mode nobody sees the results, so there is nothing to override.

**Why 2 in 630?** With 2 or fewer wrong in 630, we can be about 95% confident that the true rate is below 1%. One clean week with 50 results would not show that.

**What it takes:** about 20 customers with 8 invoices each, if a typical invoice gives 4 Match results. That is 160 invoices and about 640 results. The 4 is an assumption to check in the first week.

**Who decides what is wrong?** A second person with accounting knowledge checks each invoice without seeing SecondLook's answer. The reviewer's own decision isn't enough, because reviewers miss things too. At about 5 minutes an invoice, that is roughly 13 hours of work.

**Stopping an easy cheat:** SecondLook could avoid mistakes by answering "Couldn't verify" to everything. So the run only counts if that result averages 2 or fewer per invoice, the same limit as in the PRD.

## 3. Full staged rollout

**(Stretch)** All three stages, each with a hypothesis and a sample size.

Each stage lets the AI do a little more, and each has to be earned with different evidence.

| | 1. Shadow Mode | 2. Assisted Review | 3. Selective Auto-Approve |
|---|---|---|---|
| **Who decides** | The person, without seeing the AI's results | The person, with the check sheet | The AI, for a narrow set of invoices. People decide the rest |
| **Hypothesis** | When SecondLook says Match, it is wrong 1% of the time or less | A result for each check, and trust that recovers check by check, lifts Week 3 use from 32% to 50% | On invoices where every check has earned trust, a wrong approval happens less than 0.5% of the time |
| **What we count** | Wrong Match results | Customers still active in days 15 to 21 | Invoices the AI would have approved wrongly |
| **Sample** | 630 Match results | 60 new customers | 600 qualifying invoices, with people still deciding |
| **Move on if** | 2 or fewer are wrong | 26 or more are still active, and silent errors stay at 1% or less | None are wrong |
| **Window** | 28 days | 21 days for each customer | Up to 90 days |
| **If not** | The kill rule in section 2 | Stay here and interview the customers who left | Auto-approve stays off |

### Why these sample sizes

- **Shadow Mode, 630 results:** explained in section 2.
- **Assisted Review, 60 customers:** if nothing improved and the true rate were still 32%, 26 or more of 60 would stay only about 4% of the time. If the true rate is 50%, we would see 26 or more about 88% of the time.
- **Selective Auto-Approve, 600 invoices:** with none wrong in 600, we can be about 95% confident that the true rate is below 0.5%. One wrong is enough to fail, because here nobody looks before the approval.

### What Selective Auto-Approve would allow

The PRD cuts auto-approve from this sprint. This is the evidence that would bring it back. An invoice qualifies only if:

- all seven checks are a Match, and each one is at Spot-check for that vendor
- the total is under ₹10,000 (a starting limit, not a researched one)
- the customer has switched it on, and can switch it off at any time

It approves but never pays. 1 in 5 approvals is still checked by a person before export. One wrong approval switches it off for that vendor. Two in 28 days, across all customers, switch it off for everyone.

**Our beta is too small for stage 3.** If a customer has 8 invoices every 28 days and 3 in 10 qualify, reaching 600 in 90 days takes about 78 customers. With 20 customers it would take almost a year. So the honest plan is to stop at Assisted Review until we have grown.

**Our interviews also point against it.** One of the [three people we interviewed](01_user_research.md) checks everything involving money by hand. If customers want money checks kept open, no invoice would qualify, and stage 3 should not be built.

## 4. What this can't tell us

- **The rule is strict on purpose.** Even if the true error rate is 0.3%, we would fail about 3 times in 10. I would rather delay a good version than ship one that breaks trust.
- **630 results are not fully independent.** One misread invoice can cause several wrong results, so the real confidence is somewhat lower than 95%.
- **Assisted Review is compared with the earlier 32%, not with a group running at the same time.** A better set of customers could also lift the number. With enough customers, we would split them at random.
- **Shadow Mode tests accuracy, not trust.** Whether people stay is only answered in Assisted Review, by the Week 3 numbers.
- **Invoices often bunch up at month end,** which can move the North Star. We check the count of invoices received before blaming the product.
- **Some mistakes surface after 14 days.** They are added to the silent error rate when found, and the earlier North Star is corrected.
