# SecondLook: PRD and strategy

**Author:** Aqifa
**Product:** SecondLook, an invoice checker for small finance teams
**Team:** 1 AI Engineer and 1 Full-Stack Engineer, one 4-week sprint

**One AI mistake should cost the AI one job, not all of them.** If SecondLook misreads the tax on one vendor's invoice, only the tax check for that vendor goes back to full review. Everything it does well carries on.

This plan builds on the [ChatGPT and Gemini tests in Part B](02_competitive_teardown.md). Claude helped draft this file.

## 1. Focus

**Segment: the one person at an Indian SMB who both checks vendor invoices and answers for the payment.** They receive GST invoices as PDFs from vendors who bill repeatedly, compare them with a purchase order (PO), and have no dedicated invoice software. Vague AI costs them twice: they redo the check, and they still carry the blame if the payment is wrong.

We are not serving finance teams with multi-step approval chains, one-off vendors, or purchases with no written price.

**Core Job-to-Be-Done**

> When a vendor invoice arrives and I have to say pay or don't pay, show me which lines need my eyes, so I can decide without redoing the whole check and can explain the decision later.

**How we answer the three causes of the trust cliff**

| Cause | Evidence from Part B | Our answer |
|---|---|---|
| Nobody knows when to check | ChatGPT's 99% and Gemini's 95% were for the right decision, but neither score pointed to the weak line | A result for each check, with its source |
| Trust collapses after one mistake | ChatGPT passed a wrong ₹50,000 base price directly above a total it correctly failed | A track record for each vendor and check, so a mistake stays contained |
| Value comes too slowly | Not tested | First result from one PDF, with no accounts to connect |

**Goals**

| Metric | Baseline | Target | Window |
|---|---|---|---|
| Beta customers still active in Week 3 | 32% (68% have stopped, per the brief) | 50% | Next beta group, days 15 to 21 |
| Time to first useful result | Not measured yet | Under 2 minutes | First session |

## 2. Sprint scope: three features

### Feature 1: Check sheet

The reviewer uploads one invoice PDF and types or uploads the PO. SecondLook runs seven checks and marks each one **Match**, **Mismatch** or **Couldn't verify**, with both values and their sources beside it.

**AI reads, code decides.** The AI pulls values from the PDF and points to where it found them. Fixed rules do the comparing, so the same values always give the same result. For item descriptions, the AI can suggest a fit but never marks a match on its own.

The ACME invoice from Part B, checked against test order PO-0412:

| Check | Result | Reason |
|---|---|---|
| Arithmetic | Match | ₹50,000 + ₹9,000 = ₹59,000 |
| Duplicate | Couldn't verify | No earlier ACME invoices to compare with yet |
| Amount against PO | Mismatch | ₹59,000 billed, ₹50,000 agreed including GST. ₹9,000 over |
| Payment terms | Mismatch | 30 days on the invoice, 45 on the PO |
| Item | Couldn't verify | "IT Equipment" may or may not be the laptop ordered |
| GST type | Couldn't verify | CGST + SGST charged. If delivery was to Odisha, it should be IGST. The invoice doesn't state the place of supply |
| Missing details | Mismatch | Buyer GSTIN and place of supply are absent |

A Match always has a source on both sides or a visible calculation. Amounts are compared like for like, which prevents ChatGPT's base price error.

### Feature 2: Trust record

Each vendor and check pair has its own status. "ACME: payment terms" can be trusted while "ACME: GST type" is not.

| Status | What the reviewer sees | How it changes |
|---|---|---|
| **Check every time** (the start) | The check is open and needs a confirmation | After 5 correct results in a row, it moves to Spot-check |
| **Spot-check** | A match is folded away. 1 in 5 is still opened for review | After one mistake, it returns to Check every time |

- Mismatches and "Couldn't verify" are always open, whatever the status.
- Only results the reviewer opened and confirmed count. Approving without looking earns nothing.
- If the same check fails for 2 vendors within 7 days, it returns to Check every time for all vendors.
- Uploading a regular vendor's last 5 invoices and confirming the results gives a head start. Otherwise a vendor who bills monthly would take 5 months to reach Spot-check.

Five in a row can still be luck. So the status only decides how much is folded away: it never approves an invoice, and spot checks never stop.

### Feature 3: Decision and override log

The reviewer approves, holds or rejects. Each entry records who decided, when, the reason, any proof, and which checks were still open. An override needs a name and a reason. Entries can't be edited, so a correction is a new entry. Approved invoices export as a CSV, and SecondLook never moves money.

**Accepting a price does not fix a tax error.** An owner can accept ₹9,000 extra or shorter terms, because that is a commercial choice. GST problems and missing details stay open until a corrected invoice or the missing fact arrives. The ACME invoice can still go through, but it reads **"Approved with 2 open issues"**: GST type and missing details.

In Part B, one sentence about the owner's approval moved ChatGPT from NO to YES. Gemini kept price and tax apart. SecondLook does the same, and records who approved.

### Capacity

Estimated working days:

| Work | AI Engineer | Full-Stack Engineer | Total |
|---|---|---|---|
| Check sheet | 8 | 6 | 14 |
| Trust record | 4 | 5 | 9 |
| Decision and override log | 1 | 6 | 7 |
| Testing on real invoices, and fixes | 4 | 1 | 5 |
| Buffer | 3 | 2 | 5 |
| **Total** | **20** | **20** | **40** |

| Week | Milestone |
|---|---|
| 1 | One clean PDF gives a check sheet with sources |
| 2 | All seven checks run, and unreadable scans are handled |
| 3 | Decisions are logged, and corrections change the trust record |
| 4 | Past-invoice upload, testing, fixes, beta release |

If time runs short, past-invoice upload is cut first, then spot checks, leaving every check fully open. The log and "Couldn't verify" are never cut, because they answer the failures found in Part B.

## 3. Anti-roadmap: four attractive features we cut

| Feature | Why it is tempting | Why we cut it | What would bring it back |
|---|---|---|---|
| **Auto-approve and auto-pay** | The biggest time saving | **Risk.** A wrong payment may not come back, and there is no measured error rate yet. One sentence turned ChatGPT's NO into YES | A measured silent error rate from real use, starting with small amounts |
| **One confidence score per invoice** | Easy to build and quick to read | **Evidence from Part B.** 99% and 95% were both on the right decision, yet neither showed which line needed rechecking | Nothing planned. A count such as "2 need you" does this job better |
| **Two-way sync with Tally or Zoho Books** | Removes retyping | **Effort.** An estimated 10 to 15 of our 40 days for one system, and more setup before the first result | Customers who stay past Week 3 name CSV export as their main problem |
| **Chat assistant for invoices** | Expected of an AI product | **Risk.** In chat, an approval is just a sentence with no proof, and answers change with the wording | Reviewers often need questions the check sheet can't answer |

## 4. AI failure matrix

The brief's support examples are translated to vendor invoices. **[Brackets]** mark buttons. "Priya", the ₹1,18,000 invoice, the ₹1,00,000 limit and the two versions of PO-0427 are illustrative.

| Situation | UX pattern | Exact microcopy | Fallback | Feedback signal |
|---|---|---|---|---|
| **Low confidence or unclear input.** Half the scan is unreadable | Readable fields are filled in. Unreadable ones stay **empty**, beside a crop of the scan. No guesses in grey text | "I can't read the total or the GST lines on this scan. I've left them blank instead of guessing. The other 5 fields are ready to check."<br>**[Type them in] [Ask vendor for a clearer copy]** | The reviewer types the values and the checks run on those. If the invoice number or total is still missing, it can be held but not approved | Which field failed, for which vendor, and the value typed. Whether a clearer copy was requested |
| **Sources conflict.** Two versions of one PO show different payment terms | Both versions side by side with dates and the differing line highlighted. **Neither is preselected** | "Two versions of PO-0427 disagree. 2 Dec says 45 days. 9 Dec says 30 days. The invoice says 30. Which one applies?"<br>**[Use 2 Dec] [Use 9 Dec] [I'm not sure, hold it]** | The check stays at Couldn't verify and the invoice is held. A message to the PO's owner is drafted for the reviewer to send | Version chosen, by whom, and why. How often the newer version was right, before we ever suggest a default |
| **User overrides the AI.** The reviewer rejects a suggested hold | One question with quick reasons, no "are you sure?". It separates **"the AI is wrong"** from **"the AI is right, but we accept it"** | "You're approving ₹9,000 above the PO. What happened?"<br>**[The check is wrong] [We accept the difference] [Something else]**<br>After: "Logged. This applies to this invoice only. The GST type and missing details are still open." | The human decision stands. The next ACME invoice is checked as usual, so one exception can't become a rule | "Check is wrong" lowers that vendor and check in the trust record. "We accept it" doesn't, because the AI was right. Both are logged |
| **High-stakes action that can't be undone.** Approving payment above the customer's limit (the brief uses $1,000; our sample limit is ₹1,00,000) | A separate confirmation screen with amount, payee and open issues. The reviewer **types the amount**, and a second named person confirms | "You're approving ₹1,18,000 to ACME Supplies. 1 issue is still open: GST type. Once the bank sends this, SecondLook can't reverse it. Type the amount to continue."<br>**[Send to Priya for second approval] [Hold]** | With no reply it stays **Not approved**, and time never approves it. If the firm has one approver, they confirm again the next working day. Approval can be withdrawn until export | Time spent on the screen, amount typed wrongly, issues open at approval, second approver's changes, and any payment later found wrong |

### Two more cases

**(Stretch)** Slow response and missing data.

| Situation | UX pattern | Exact microcopy | Fallback | Feedback signal |
|---|---|---|---|---|
| **Slow response.** Reading takes longer than 8 seconds | Each check appears as soon as it is ready, so the reviewer can start. Unfinished checks say **Waiting**, never Match. Approve stays off until every check finishes or is stopped | "Still reading the tax lines. 5 of 7 checks are ready, so you can start on those. Arithmetic and GST type are waiting."<br>**[Keep going] [Stop and type them in]** | After 60 seconds it stops by itself, and unfinished checks become Couldn't verify. The reviewer types the values or tries once more. Finished checks are kept | Seconds to the first and last check, which field was slow, file size and pages, and whether the reviewer waited, typed or left |
| **Missing data.** The invoice is readable, but there is no PO | The 4 checks that don't need a PO run as usual. The other 3 show **what is missing**, not an error. A past invoice is never used as the agreed price | "I don't have a PO for this invoice, so I can't check the amount, payment terms or item. The other 4 checks are done."<br>**[Add the PO] [Type what was agreed] [Hold]** | The 3 checks stay at Couldn't verify. The reviewer can still approve with a name and reason, and the log says "No PO to compare with" | Which document was missing, for which vendor, and whether it was added later. If this is common, the plan for firms without POs in section 5 moves up |

These two are designed here but not built in the prototype. The 8 seconds comes from the brief. The 60 seconds is our starting guess.

**The rule behind all six:** when the AI is unsure, the invoice waits for a person. Silence, a missing value or a timeout never counts as a yes.

## 5. Open risks

The [three interviews in Part A](01_user_research.md) bear on some of these. None of the three people checks vendor invoices against an order, so these are leads, not answers.

| Risk | What we would change |
|---|---|
| After one mistake, people may stop trusting the whole tool, not just one check. In the interviews, both people who use AI kept using it after mistakes, but only on lower-stakes work or with their own checks on top | Replace the trust record with a stronger recovery flow after the first mistake |
| Some firms may have no written PO or agreed price. The interviews didn't cover this | Compare with the vendor's past invoices instead |
| Chasing approvals may be a bigger pain than checking. One of the three said missed deadlines delay their approvals, and that coordination is the worst part | Move second approval ahead of the trust record |
| Too many "Couldn't verify" results could feel like extra work. Our starting limit is 2 per invoice on average in the first 2 weeks | Fix the check causing most of them, and reuse facts the vendor has already given |
| People may still open every check that involves money, so Spot-check saves less time than we expect. One of the three checks anything involving money by hand | Keep money checks open and measure the time saved on the others |
| Reviewers may confirm without reading | Watch for confirmations too fast to be real, and use known errors in practice invoices only |
| A GST rule may be outdated or too simple | Link the rule beside each result, and have an accountant review the rules before beta |
