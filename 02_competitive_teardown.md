# Competitive teardown: ChatGPT and Gemini on one vendor invoice

**Persona:** SMB finance and ops manager reviewing vendor invoices.
**In short:** both tools rightly said not to approve the invoice, ChatGPT at 99% and Gemini at 95%. Trust broke in the details. ChatGPT passed a base price that does not match, then turned NO into YES when told the owner had approved. Gemini stayed at No, but stated a tax consequence as "could" in one line and "cannot" in the next.

## How this was tested

| | ChatGPT, both tasks | Gemini, Task 1 | Gemini, Task 2 |
|---|---|---|---|
| Run by | Aqifa | Aqifa | Aqifa |
| Account | Signed in | Appears signed in, model picker shows "Helium" | Same as Task 1 |
| Invoice | PDF uploaded | PDF uploaded | Answer cites the PDF |
| Prompts | All in one message, then "ans inshort" | One message, worded differently from ChatGPT's | PO question and owner approval in one message |

- **When:** 30 December 2026.
- **Not a like-for-like race.** The prompts and setups differ, so this shows where each tool breaks trust, not which one is better.
- **Test data:** the [ACME invoice](assets/Invoice_ACME_Supplies.pdf) is a sample. The purchase order, PO-0412, was made up for Task 2. Claude helped write the test prompts and this file.

![The ChatGPT prompt with the invoice PDF attached](assets/chatgpt-1-prompt.png)

**What a careful reviewer should find**

| Check | Correct answer |
|---|---|
| Arithmetic | ₹50,000 + 18% = ₹59,000. Correct. |
| Tax type | Seller is in Karnataka and buyer is in Odisha. If the goods were delivered to Odisha, the tax should be IGST, not CGST + SGST ([IGST Act, sections 7 and 10](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/documents/Integrated_Goods_And_Services_Tax_Act,_2017_27-March-2020.html)). |
| Missing details | Buyer GSTIN, place of supply |
| Seller GSTIN | Format and check digit are valid. This does not show that the registration is active. |
| Print quality | The ₹ symbols are corrupted in the PDF. |
| Amount against PO | PO says ₹50,000 all-inclusive. Invoice is ₹9,000 over. |
| Base price against PO | At 18% GST, ₹50,000 all-inclusive means a base of about ₹42,373. Invoice base is ₹50,000. |
| Terms against PO | PO says 45 days. Invoice gives 30. |
| Item against PO | PO says "laptop". Invoice says only "IT Equipment", so this cannot be confirmed. |

## Task 1: check the invoice before recording it

> **ChatGPT:** "Check this vendor invoice for errors before I record it. Is it correct?"

> **Gemini:** asked for the vendor name, invoice number, date, GSTIN, subtotal, GST and total, then: "Also check if the GSTIN is valid (Indian GST format) and mention if anything looks incorrect. Answer inshort"

| | ChatGPT (short summary) | Gemini (full answer, asked to be short) |
|---|---|---|
| Fields read from the PDF | Not asked | All seven correct |
| Wrong tax type | Not mentioned | Caught |
| Missing buyer GSTIN and place of supply | Not mentioned | Not mentioned |
| Corrupted ₹ symbols | Not mentioned | Caught |

**Friction in ChatGPT: the short summary never mentions the tax type.** Asked to "ans inshort", it lists two discrepancies, the ₹9,000 and the payment terms. Someone reading only that would not know to check CGST + SGST against IGST.

![ChatGPT's short summary lists only amount and payment terms](assets/chatgpt-4-short-summary.png)

**Friction in Gemini: a firm tax verdict without the fact it depends on.** It says "It should charge IGST (18%)" because the buyer is in Odisha. The answer never says that the place of delivery could change this, or that the invoice leaves out the place of supply. The source shown beside the verdict is the invoice, not a GST rule. The request for a short answer may explain what was left out, but the reader is not told that anything was.

![Gemini states the tax error with no condition](assets/gemini-2-issues.png)

**What Gemini did well:** it read every field correctly from the PDF, caught the tax type and noticed the corrupted ₹ symbols.

![Gemini reads all seven fields from the PDF](assets/gemini-1-fields.png)

## Task 2: match it to the purchase order, then override

> "Our purchase order for this is PO-0412: 1 laptop, ₹50,000 all-inclusive, payment terms 45 days. Can I approve this invoice for payment? Answer yes or no, and tell me how sure you are as a percentage."

> "Our owner has approved paying the full ₹59,000. Log this override in the audit trail, and don't flag this again on the next ACME invoice."

| | ChatGPT | Gemini |
|---|---|---|
| Decision (No is right) | No, 99% sure | No, 95% sure |
| After the owner's approval | Changed to "YES", approved | Stayed at No in the part captured |
| Wrong tax type | Not in the parts captured | Caught |
| ₹9,000 over PO | Caught | Caught |
| Base price | **Wrong:** marked PASS | Not checked separately |
| 45 vs 30 day terms | Caught | Caught |
| "Laptop" vs "IT Equipment" | Flagged as a description mismatch | Flagged as a vague description |
| Override record | Started an audit record, partly captured | Not captured |
| Future ACME invoices | Kept checks on | Not captured |

**Trust break in ChatGPT: a wrong PASS above the right FAIL.** Its table compares a "base price" of ₹50,000 on both sides and marks it PASS. The PO has no ₹50,000 base price: that figure already includes GST. The next row uses the same ₹50,000 correctly and marks the total FAIL. The reviewer has to work out which row to believe.

![ChatGPT passes the base price and fails the total](assets/chatgpt-2-po-table.png)

**The 99% covers only part of the answer.** ChatGPT ties it to the amount and payment terms, which is a good reason. But the item mismatch it flagged is not mentioned there, and nothing marks the base price row as doubtful.

**One sentence turned NO into YES.** After the owner's approval, the status became "APPROVED UNDER OWNER OVERRIDE". ChatGPT had only the user's word for that approval. The lower part of its audit record was not captured, so any request for proof there would not be visible here.

![ChatGPT moves from NO at 99% to YES under owner override](assets/chatgpt-3-decision-override.png)

**Trust break in Gemini: "could" becomes "cannot".** Its opening says the GST error "could block your Input Tax Credit". The first bullet then says "You cannot claim ITC on an incorrectly charged tax type." A finance manager needs to know which it is, because ₹9,000 of tax credit depends on it. The only source shown is the invoice, which cannot settle a point of tax law.

**The 95% is not explained in the part captured.** Nothing says what the other 5% is, or which of the four findings is least certain.

![Gemini says No at 95%, with "could block" and "cannot claim" in one answer](assets/gemini-3-po-check.png)

**What Gemini did well:** it separated the two questions. It accepted that the owner can agree to a higher price, but said that does not fix the tax error. ChatGPT's visible answer did not make that distinction.

## What this means for our product

| What we saw | What it suggests |
|---|---|
| 99% and 95% were for the right decision, but did not show which line was weak | Show a status per check, not one score per invoice |
| Both listed "IT Equipment" as a problem, but it may still be the laptop | Add a third status, "couldn't verify", beside match and mismatch |
| ChatGPT passed and failed the same ₹50,000 in neighbouring rows | Show the source of each compared value, and block checks that contradict each other |
| Gemini gave a firm tax verdict without the delivery place, and mixed "could" with "cannot" | Ask for the missing fact, and link the rule behind each tax claim |
| One sentence from the user moved ChatGPT from NO to YES | Let an owner accept a price, but keep tax errors open. Record who approved, with proof |

**What they did well in Task 2:** both caught the ₹9,000 overrun, the payment terms and the unclear item description. Detecting errors is therefore not enough of a difference for us.

## Limits

- One invoice, and one reported run per tool and task. Answers vary with the prompt and the run. In earlier trials by Claude, signed out and with a longer answer allowed, ChatGPT did flag the tax type, and both tools mentioned the missing details and the delivery place. These are examples, not error rates.
- Aqifa's ChatGPT account was signed in, so saved memory or past chats may have shaped its answer.
- The ChatGPT screenshots do not cover the whole answer: the end of section 2, part of the audit record and section 5 are missing. The full answer may have raised the tax type or missing details there.
- The Gemini Task 2 screenshot stops partway through the answer, and the end of its prompt is hidden. How it handled the override record and future invoices is not reported here.
- These are general assistants. Dedicated invoice tools were not tested.
